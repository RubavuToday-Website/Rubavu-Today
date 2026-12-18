import {
  API_BASE_URL,
  resolveApiBaseUrl,
  addPost,
  deletePost,
  getPublicPosts,
  getPostBySlug,
  getPosts,
  getPostsByDepartment,
  invalidatePostsCache,
  searchPosts,
  updatePost,
  uploadProfileImage,
} from './api';
import { ARTICLE_LANGUAGE_STORAGE_KEY } from '../utils/articleLanguage';

describe('api service', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
    localStorage.removeItem(ARTICLE_LANGUAGE_STORAGE_KEY);
    invalidatePostsCache();
  });

  it('uses the local proxy for localhost development despite a configured remote API', () => {
    expect(resolveApiBaseUrl(
      'localhost',
      'http://localhost:3000',
      'https://api.rubavutoday.com/api',
      'development'
    )).toBe('http://localhost:3000/api');
  });

  it('uses the configured API URL for localhost when explicitly enabled', () => {
    expect(resolveApiBaseUrl(
      'localhost',
      'http://localhost:3000',
      'https://api.rubavutoday.com/api',
      'development',
      true
    )).toBe('https://api.rubavutoday.com/api');
  });

  it('keeps the configured API URL outside localhost development', () => {
    expect(resolveApiBaseUrl(
      'www.rubavutoday.com',
      'https://www.rubavutoday.com',
      'https://api.rubavutoday.com/api',
      'production'
    )).toBe('https://api.rubavutoday.com/api');
  });

  it('keeps English and Kinyarwanda cached feeds separate', async () => {
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          { id: 1, title: 'English story', language: 'en', status: 'approved' },
        ],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          { id: 2, title: 'Inkuru', language: 'rw', status: 'approved' },
        ],
      });

    const english = await getPosts('en');
    const kinyarwanda = await getPosts('rw');

    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(english.map((post) => post.language)).toEqual(['en']);
    expect(kinyarwanda.map((post) => post.language)).toEqual(['rw']);
  });

  afterEach(() => {
    jest.resetAllMocks();
    localStorage.removeItem(ARTICLE_LANGUAGE_STORAGE_KEY);
    invalidatePostsCache();
  });

  it('fetches posts from the backend API', async () => {
    const expected = [
      {
        id: 1,
        title: 'Test post',
        category: 'News',
        language: 'rw',
        description: 'Demo content',
        image: 'https://example.com/image.jpg',
        summary: 'Demo content',
        content: 'Demo content',
        status: 'approved',
      },
    ];

    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => expected,
    });

    const result = await getPosts();

    expect(global.fetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/posts?language=rw&feedVersion=2&page=1&limit=100`
    );
    expect(result).toMatchObject(expected);
  });

  it('uses the versioned and language-filtered public feed endpoint', async () => {
    localStorage.setItem(ARTICLE_LANGUAGE_STORAGE_KEY, 'en');
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => [
        { id: 1, title: 'English story', language: 'en' },
        { id: 2, title: 'Inkuru', language: 'rw' },
      ],
    });

    const result = await getPublicPosts();

    expect(global.fetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/posts?language=en&feedVersion=2`,
      expect.objectContaining({ headers: expect.any(Object) })
    );
    expect(result.map((post) => post.language)).toEqual(['en']);
  });

  it('filters mixed feed responses to the visitor selected article language', async () => {
    localStorage.setItem(ARTICLE_LANGUAGE_STORAGE_KEY, 'en');
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => [
        { id: 1, title: 'English story', language: 'en', status: 'approved' },
        { id: 2, title: 'Inkuru', language: 'rw', status: 'approved' },
      ],
    });

    const result = await getPosts();

    expect(global.fetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/posts?language=en&feedVersion=2&page=1&limit=100`
    );
    expect(result.map((post) => post.language)).toEqual(['en']);
  });

  it('uses the homepage selected language for the feed request', async () => {
    localStorage.setItem(ARTICLE_LANGUAGE_STORAGE_KEY, 'rw');
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => [
        { id: 1, title: 'English story', language: 'en', status: 'approved' },
        { id: 2, title: 'Inkuru', language: 'rw', status: 'approved' },
      ],
    });

    const result = await getPosts('en');

    expect(global.fetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/posts?language=en&feedVersion=2&page=1&limit=100`
    );
    expect(result.map((post) => post.title)).toEqual(['English story']);
  });

  it('surfaces an API response that omits article language metadata', async () => {
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          { id: 1, title: 'English story', status: 'approved' },
        ],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          { id: 2, title: 'English story', language: 'en', status: 'approved' },
        ],
      });

    await expect(getPosts('en')).rejects.toThrow(
      'The posts API response is missing article language data.'
    );
    await expect(getPosts('en')).resolves.toHaveLength(1);
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it('refreshes a cached empty feed when the homepage reloads', async () => {
    global.fetch
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          { id: 1, title: 'English story', language: 'en', status: 'approved' },
        ],
      });

    await getPosts('en');
    const refreshed = await getPosts('en', { forceRefresh: true });

    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(global.fetch).toHaveBeenNthCalledWith(
      2,
      `${API_BASE_URL}/posts?language=en&feedVersion=2&page=1&limit=100`,
      { cache: 'no-store' }
    );
    expect(refreshed.map((post) => post.title)).toEqual(['English story']);
  });

  it('uses the homepage selected language for department feeds', async () => {
    localStorage.setItem(ARTICLE_LANGUAGE_STORAGE_KEY, 'rw');
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => [
        {
          id: 1,
          title: 'English health story',
          category: 'Amakuru',
          amakuru_department: 'Ubuzima',
          language: 'en',
          status: 'approved',
        },
        {
          id: 2,
          title: "Inkuru y'ubuzima",
          category: 'Amakuru',
          amakuru_department: 'Ubuzima',
          language: 'rw',
          status: 'approved',
        },
      ],
    });

    const result = await getPostsByDepartment('Ubuzima', 'en');

    expect(global.fetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/posts?department=Ubuzima&language=en&feedVersion=2&page=1&limit=100`
    );
    expect(result.map((post) => post.title)).toEqual(['English health story']);
  });

  it('filters search responses to the requested article language', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        posts: [
          { id: 1, title: 'English story', language: 'en' },
          { id: 2, title: 'Inkuru', language: 'rw' },
        ],
      }),
    });

    const result = await searchPosts('news', { language: 'en' });

    expect(global.fetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/search?q=news&page=1&limit=12&language=en`,
      { signal: undefined }
    );
    expect(result.posts.map((post) => post.language)).toEqual(['en']);
  });

  it('does not return a direct article URL when its language differs from the selection', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        id: 2,
        slug: 'inkuru',
        title: 'Inkuru',
        language: 'rw',
        status: 'approved',
      }),
    });

    const result = await getPostBySlug('inkuru', 'en');

    expect(global.fetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/posts/slug/inkuru?language=en`
    );
    expect(result).toBeNull();
  });

  it('uploads a post with its fields and image as multipart form data', async () => {
    const formData = new FormData();
    formData.append('title', 'New post');
    formData.append('description', 'Uploaded from admin dashboard');
    formData.append('category', 'Amakuru');
    formData.append('language', 'en');
    formData.append('image', new File(['image content'], 'news.png', { type: 'image/png' }));

    const expected = {
      id: 2,
      title: 'New post',
      category: 'Amakuru',
      description: 'Uploaded from admin dashboard',
      image: 'data:image/png;base64,aW1hZ2UgY29udGVudA==',
    };

    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => expected,
    });

    const result = await addPost(formData);

    expect(global.fetch).toHaveBeenCalledWith(
      `${API_BASE_URL}/posts`,
      expect.objectContaining({
        method: 'POST',
      })
    );

    const requestBody = global.fetch.mock.calls[0][1].body;
    expect(requestBody).toBeInstanceOf(FormData);
    expect(requestBody.get('title')).toBe('New post');
    expect(requestBody.get('description')).toBe('Uploaded from admin dashboard');
    expect(requestBody.get('category')).toBe('Amakuru');
    expect(requestBody.get('language')).toBe('en');
    expect(requestBody.get('image')).toBeInstanceOf(File);
    expect(result).toEqual(expected);
  });

  it('includes the article language when converting post objects to form data', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ id: 3, title: 'English story', language: 'en' }),
    });

    await addPost({ title: 'English story', language: 'en' });

    const requestBody = global.fetch.mock.calls[0][1].body;
    expect(requestBody.get('language')).toBe('en');
  });

  it('does not default a missing article language to Kinyarwanda', async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ id: 4, title: 'No language' }),
    });

    await addPost({ title: 'No language' });

    const requestBody = global.fetch.mock.calls[0][1].body;
    expect(requestBody.get('language')).toBeNull();
  });

  it('updates and deletes posts through the API service', async () => {
    const formData = new FormData();
    formData.append('title', 'Updated post');
    formData.append('description', 'Updated content');
    formData.append('category', 'Ubukungu');

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ id: 7, title: 'Updated post', category: 'Ubukungu', description: 'Updated content', image: null }),
    }).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    const updated = await updatePost(7, formData);
    const deleted = await deletePost(7);

    expect(updated.title).toBe('Updated post');
    expect(deleted).toEqual({ success: true });
  });

  it('stores profile image URLs from the canonical auth payload', async () => {
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' });

    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        profile_image: '/uploads/profiles/profile-7.png',
        profile_image_url: '/uploads/profiles/profile-7.png',
      }),
    });

    localStorage.setItem('token', 'abc123');
    localStorage.setItem('user', JSON.stringify({ id: 7, full_name: 'Test User', role_type: 'employee' }));

    await uploadProfileImage(file);

    const stored = JSON.parse(localStorage.getItem('user'));
    expect(stored.profile_image).toBe('/uploads/profiles/profile-7.png');
    expect(stored.profile_image_url).toBe('/uploads/profiles/profile-7.png');
  });

  it('sends the selected profile File under the backend image field', async () => {
    const file = new File(['avatar'], 'avatar.webp', { type: 'image/webp' });

    global.fetch.mockResolvedValue({
      ok: true,
      json: async () => ({
        profile_image: '/uploads/profiles/profile-7.webp',
        profile_image_url: '/uploads/profiles/profile-7.webp',
      }),
    });

    localStorage.setItem('token', 'abc123');
    localStorage.setItem('user', JSON.stringify({ id: 7, full_name: 'Test User' }));

    await uploadProfileImage(file);

    const requestBody = global.fetch.mock.calls[0][1].body;
    expect(requestBody.get('image')).toBe(file);
  });
});
