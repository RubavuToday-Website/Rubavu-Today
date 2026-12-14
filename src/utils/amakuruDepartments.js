export const AMAKURU_DEPARTMENTS = [
  { name: "Ubuzima", slug: "ubuzima" },
  { name: "Iyobokamana", slug: "iyobokamana" },
  { name: "Poritike", slug: "poritike" },
  { name: "Ikoranabuhanga", slug: "ikoranabuhanga" },
  { name: "Mu Karere", slug: "mu-karere" },
  { name: "Mu Mahanga", slug: "mu-mahanga" },
  { name: "Ubuvumbuzi", slug: "ubuvumbuzi" },
  { name: "Uburezi", slug: "uburezi" },
];

const AMAKURU_DEPARTMENT_LABELS = {
  rw: {
    Byose: "Byose",
    Ubuzima: "Ubuzima",
    Iyobokamana: "Iyobokamana",
    Poritike: "Poritike",
    Ikoranabuhanga: "Ikoranabuhanga",
    "Mu Karere": "Mu Karere",
    "Mu Mahanga": "Mu Mahanga",
    Ubuvumbuzi: "Ubuvumbuzi",
    Uburezi: "Uburezi",
  },
  en: {
    Byose: "All",
    Ubuzima: "Health",
    Iyobokamana: "Religion",
    Poritike: "Politics",
    Ikoranabuhanga: "Technology",
    "Mu Karere": "Local",
    "Mu Mahanga": "World",
    Ubuvumbuzi: "Innovation",
    Uburezi: "Education",
  },
  fr: {
    Byose: "Tout",
    Ubuzima: "Santé",
    Iyobokamana: "Religion",
    Poritike: "Politique",
    Ikoranabuhanga: "Technologie",
    "Mu Karere": "Régional",
    "Mu Mahanga": "International",
    Ubuvumbuzi: "Innovation",
    Uburezi: "Éducation",
  },
  sw: {
    Byose: "Zote",
    Ubuzima: "Afya",
    Iyobokamana: "Dini",
    Poritike: "Siasa",
    Ikoranabuhanga: "Teknolojia",
    "Mu Karere": "Kikanda",
    "Mu Mahanga": "Kimataifa",
    Ubuvumbuzi: "Ubunifu",
    Uburezi: "Elimu",
  },
};

export const translateAmakuruDepartment = (department, language = "rw") =>
  AMAKURU_DEPARTMENT_LABELS[language]?.[department] || department;

export const isAmakuruCategory = (category) =>
  String(category || "").trim().toLowerCase() === "amakuru";

export const getAmakuruDepartmentBySlug = (slug) =>
  AMAKURU_DEPARTMENTS.find((department) => department.slug === slug) || null;

export const getAmakuruDepartmentSlug = (name) =>
  AMAKURU_DEPARTMENTS.find(
    (department) => department.name.toLowerCase() === String(name || "").trim().toLowerCase()
  )?.slug || "";

const getPostAuthorCandidates = (post) => {
  const author = post?.author;
  const authorObject = author && typeof author === "object" ? author : null;

  return [
    post?.author_display_name,
    post?.author_name,
    post?.Author,
    typeof author === "string" ? author : null,
    authorObject?.display_name,
    authorObject?.name,
  ];
};

/* "Uwubuntu Michel (Mika)" -> "uwubuntu michel" so an author matches
   regardless of whether the optional nickname is present. */
const normalizeAuthorKey = (value) =>
  String(value || "")
    .replace(/\([^)]*\)/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

export const filterAmakuruPosts = (posts, { category = "", department = "", query = "", author = "" } = {}) => {
  const normalizedCategory = String(category || "").trim().toLowerCase();
  const normalizedDepartment = String(department || "").trim().toLowerCase();
  const normalizedQuery = String(query || "").trim().toLowerCase();
  const normalizedAuthor = normalizeAuthorKey(author);

  return (Array.isArray(posts) ? posts : []).filter((post) => {
    if (
      normalizedCategory &&
      String(post.category || "").trim().toLowerCase() !== normalizedCategory
    ) {
      return false;
    }

    if (
      normalizedDepartment &&
      String(post.amakuru_department || "").trim().toLowerCase() !== normalizedDepartment
    ) {
      return false;
    }

    if (normalizedAuthor) {
      const matchesAuthor = getPostAuthorCandidates(post).some(
        (value) => normalizeAuthorKey(value) === normalizedAuthor
      );

      if (!matchesAuthor) return false;
    }

    if (!normalizedQuery) return true;

    return [
      post.title,
      post.summary,
      post.content,
      post.category,
      post.amakuru_department,
    ].some((value) => String(value || "").toLowerCase().includes(normalizedQuery));
  });
};