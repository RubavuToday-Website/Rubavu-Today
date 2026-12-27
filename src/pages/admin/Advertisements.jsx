import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    getAdvertisements,
    addAdvertisement,
    updateAdvertisement,
    updateAdvertisementStatus,
    deleteAdvertisement,
    logout,
} from "../../services/api";
import { DashboardLayout, ModalShell, ModalHeader, ModalFooter, FormField } from "../../components/dashboard";
import { ADMIN_NAV_SECTIONS } from "./adminNav";
import OptimizedImage from "../../components/common/OptimizedImage";
import { RESOLUTION_WIDTHS } from "../../utils/images";
import { imageSizeError, MAX_IMAGE_UPLOAD_MB } from "../../utils/imageUpload";
import LinkifiedMessage from "../../components/common/LinkifiedMessage";

const DEFAULT_AD_POSITIONS = ["homepage-banner", "header", "sidebar", "footer", "inline", "between-posts"];

function Advertisements() {
    const navigate = useNavigate();
    const [ads, setAds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState(null);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [showCreate, setShowCreate] = useState(false);
    const [newTitle, setNewTitle] = useState("");
    const [newDesc, setNewDesc] = useState("");
    const [newTarget, setNewTarget] = useState("");
    const [newLink, setNewLink] = useState("");
    const [newPosition, setNewPosition] = useState("homepage-banner");
    const [newStart, setNewStart] = useState("");
    const [newEnd, setNewEnd] = useState("");
    const [newImage, setNewImage] = useState(null);

    const [showEdit, setShowEdit] = useState(false);
    const [editId, setEditId] = useState(null);
    const [editTitle, setEditTitle] = useState("");
    const [editDesc, setEditDesc] = useState("");
    const [editTarget, setEditTarget] = useState("");
    const [editLink, setEditLink] = useState("");
    const [editPosition, setEditPosition] = useState("sidebar");
    const [editStart, setEditStart] = useState("");
    const [editEnd, setEditEnd] = useState("");
    const [editStatus, setEditStatus] = useState("active");
    const [editImage, setEditImage] = useState(null);

    const load = async () => {
        try {
            const data = await getAdvertisements();
            setAds(Array.isArray(data) ? data : []);
        } catch (err) {
            setError("Unable to load advertisements.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const handleCreate = async (e) => {
        e.preventDefault();
        setError("");
        setMessage("");
        if (!newImage) {
            setError("Please select a banner image.");
            return;
        }
        try {
            await addAdvertisement({
                title: newTitle, description: newDesc || null,
                target_url: newTarget || null, link: newLink || null,
                position: newPosition, start_date: newStart || null,
                end_date: newEnd || null, status: "active",
                image: newImage,
            });
            setMessage("Banner added successfully.");
            setShowCreate(false);
            setNewTitle(""); setNewDesc(""); setNewTarget(""); setNewLink("");
            setNewPosition("homepage-banner"); setNewStart(""); setNewEnd(""); setNewImage(null);
            await load();
        } catch (err) {
            setError(err?.response?.data?.error || err?.message || "Failed to add the banner.");
        }
    };

    const openEdit = (a) => {
        setEditId(a.id);
        setEditTitle(a.title || "");
        setEditDesc(a.description || "");
        setEditTarget(a.target_url || "");
        setEditLink(a.link || "");
        setEditPosition(a.position || "sidebar");
        setEditStart(a.start_date || "");
        setEditEnd(a.end_date || "");
        setEditStatus(a.status || "active");
        setEditImage(null);
        setShowEdit(true);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        setError("");
        setMessage("");
        try {
            await updateAdvertisement(editId, {
                title: editTitle, description: editDesc || null,
                target_url: editTarget || null, link: editLink || null,
                position: editPosition, start_date: editStart || null,
                end_date: editEnd || null, status: editStatus || "active",
                image: editImage || null,
            });
            setMessage("Banner updated successfully.");
            setShowEdit(false);
            await load();
        } catch (err) {
            setError(err?.response?.data?.error || err?.message || "Failed to update the banner.");
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this banner? This cannot be undone.")) return;
        setError("");
        setMessage("");
        setBusyId(id);
        try {
            await deleteAdvertisement(id);
            setMessage("Banner deleted.");
            await load();
        } catch (err) {
            setError(err?.response?.data?.error || err?.message || "Failed to delete the banner.");
        } finally {
            setBusyId(null);
        }
    };

    const handleToggle = async (a) => {
        const next = a.status === "active" ? "inactive" : "active";
        setError("");
        setMessage("");
        setBusyId(a.id);
        try {
            await updateAdvertisementStatus(a.id, next);
            setMessage(next === "active" ? "Banner enabled." : "Banner disabled.");
            await load();
        } catch (err) {
            setError(err?.response?.data?.error || err?.message || "Failed to change banner status.");
        } finally {
            setBusyId(null);
        }
    };

    return (
        <DashboardLayout
            navigationSections={ADMIN_NAV_SECTIONS}
            roleLabel="Editorial Management"
            onLogout={() => { logout(); navigate("/admin/login", { replace: true }); }}
        >
            <div className="mx-auto max-w-6xl px-3 py-6 sm:px-6 lg:px-8">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-xl font-black text-slate-900 sm:text-2xl">Banners & Ads</h1>
                        <p className="mt-0.5 text-sm text-slate-400">Upload and manage homepage banners and advertisements.</p>
                    </div>
                    <button onClick={() => setShowCreate(true)}
                        className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-brand-200 transition hover:bg-brand-700">
                        + Add Banner
                    </button>
                </div>

                {message && (
                    <p className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">✓ {message}</p>
                )}
                {error && (
                    <p className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600"><LinkifiedMessage message={error} /></p>
                )}

                {loading ? (
                    <p className="py-10 text-center text-sm text-slate-400">Loading...</p>
                ) : ads.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
                        <p className="text-lg font-bold text-slate-700">No banners yet</p>
                        <p className="mt-1 text-sm text-slate-400">Click "+ Add Banner" to upload one.</p>
                    </div>
                ) : (
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                        <div className="hidden grid-cols-12 gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-400 md:grid">
                            <span className="col-span-3">Image</span>
                            <span className="col-span-3">Details</span>
                            <span className="col-span-2">Position</span>
                            <span className="col-span-1">Status</span>
                            <span className="col-span-3 text-right">Actions</span>
                        </div>
                        <ul className="divide-y divide-slate-100">
                            {ads.map((a) => (
                                <li key={a.id} className="grid grid-cols-1 gap-2 px-5 py-3.5 sm:grid-cols-2 md:grid-cols-12 md:items-center">
                                    <span className="col-span-3">
                                        {a.image ? (
                                            <OptimizedImage src={a.image} alt={a.title || "ad"} widths={RESOLUTION_WIDTHS.THUMB} sizes="96px" loading="lazy" className="h-12 w-24 rounded-lg object-cover" />
                                        ) : (
                                            <div className="flex h-12 w-24 items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400">n/a</div>
                                        )}
                                    </span>
                                    <span className="col-span-3 min-w-0">
                                        <p className="truncate text-sm font-semibold text-slate-800">{a.title || "Untitled"}</p>
                                        {a.description && <p className="truncate text-xs text-slate-400">{a.description}</p>}
                                        {a.link && (
                                            <a href={a.link} target="_blank" rel="noreferrer" className="text-[11px] font-semibold text-brand-600">Open link</a>
                                        )}
                                    </span>
                                    <span className="col-span-2 text-xs text-slate-500">{a.position || "sidebar"}</span>
                                    <span className="col-span-1">
                                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${a.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                                            {a.status || "inactive"}
                                        </span>
                                    </span>
                                    <span className="col-span-3 flex flex-wrap justify-end gap-2">
                                        <button onClick={() => handleToggle(a)} disabled={busyId === a.id}
                                            className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${a.status === "active" ? "bg-slate-100 text-slate-600 hover:bg-slate-200" : "bg-emerald-600 text-white hover:bg-emerald-700"}`}>
                                            {busyId === a.id ? "..." : (a.status === "active" ? "Disable" : "Enable")}
                                        </button>
                                        <button onClick={() => openEdit(a)} disabled={busyId === a.id}
                                            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60">Edit</button>
                                        <button onClick={() => handleDelete(a.id)} disabled={busyId === a.id}
                                            className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60">Delete</button>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Create modal */}
                {showCreate && (
                    <ModalShell onClose={() => setShowCreate(false)} maxWidth="max-w-lg">
                        <ModalHeader title="Add Banner" description="Upload a banner image (shown on the homepage)." onClose={() => setShowCreate(false)} />
                        <form onSubmit={handleCreate} className="space-y-4 p-5">
                            <FormField label="Title" required><input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} required className="form-input" /></FormField>
                            <FormField label="Description"><textarea value={newDesc} onChange={(e) => setNewDesc(e.target.value)} className="form-input" rows={2} /></FormField>
                            <FormField label="Target URL"><input value={newTarget} onChange={(e) => setNewTarget(e.target.value)} className="form-input" placeholder="https://..." /></FormField>
                            <FormField label="Link"><input value={newLink} onChange={(e) => setNewLink(e.target.value)} className="form-input" placeholder="https://..." /></FormField>
                            <FormField label="Position">
                                <select value={newPosition} onChange={(e) => setNewPosition(e.target.value)} className="form-select">
                                    {DEFAULT_AD_POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                                </select>
                            </FormField>
                            <div className="grid grid-cols-2 gap-3">
                                <FormField label="Start date"><input type="date" value={newStart} onChange={(e) => setNewStart(e.target.value)} className="form-input" /></FormField>
                                <FormField label="End date"><input type="date" value={newEnd} onChange={(e) => setNewEnd(e.target.value)} className="form-input" /></FormField>
                            </div>
                            <FormField label="Banner image" required><input type="file" accept="image/*" required onChange={(e) => {
                                const file = e.target.files?.[0] || null;
                                const sizeError = file ? imageSizeError(file) : "";
                                if (sizeError) {
                                    setError(sizeError);
                                    e.target.value = "";
                                    setNewImage(null);
                                    return;
                                }
                                setError("");
                                setNewImage(file);
                            }} className="form-input" /><p className="mt-1 text-xs text-slate-400">Maximum image size: {MAX_IMAGE_UPLOAD_MB} MB.</p></FormField>
                            <ModalFooter onCancel={() => setShowCreate(false)} onConfirm={handleCreate} confirmText="Upload banner" />
                        </form>
                    </ModalShell>
                )}

                {/* Edit modal */}
                {showEdit && (
                    <ModalShell onClose={() => setShowEdit(false)} maxWidth="max-w-lg">
                        <ModalHeader title="Edit Banner" description="Update the banner details or replace the image." onClose={() => setShowEdit(false)} />
                        <form onSubmit={handleSave} className="space-y-4 p-5">
                            <FormField label="Title" required><input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required className="form-input" /></FormField>
                            <FormField label="Description"><textarea value={editDesc} onChange={(e) => setEditDesc(e.target.value)} className="form-input" rows={2} /></FormField>
                            <FormField label="Target URL"><input value={editTarget} onChange={(e) => setEditTarget(e.target.value)} className="form-input" placeholder="https://..." /></FormField>
                            <FormField label="Link"><input value={editLink} onChange={(e) => setEditLink(e.target.value)} className="form-input" placeholder="https://..." /></FormField>
                            <FormField label="Position">
                                <select value={editPosition} onChange={(e) => setEditPosition(e.target.value)} className="form-select">
                                    {DEFAULT_AD_POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                                </select>
                            </FormField>
                            <div className="grid grid-cols-2 gap-3">
                                <FormField label="Start date"><input type="date" value={editStart} onChange={(e) => setEditStart(e.target.value)} className="form-input" /></FormField>
                                <FormField label="End date"><input type="date" value={editEnd} onChange={(e) => setEditEnd(e.target.value)} className="form-input" /></FormField>
                            </div>
                            <FormField label="Status">
                                <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)} className="form-select">
                                    <option value="active">active</option>
                                    <option value="inactive">inactive</option>
                                </select>
                            </FormField>
                            <FormField label="Image (unchanged if not replaced)"><input type="file" accept="image/*" onChange={(e) => {
                                const file = e.target.files?.[0] || null;
                                const sizeError = file ? imageSizeError(file) : "";
                                if (sizeError) {
                                    setError(sizeError);
                                    e.target.value = "";
                                    setEditImage(null);
                                    return;
                                }
                                setError("");
                                setEditImage(file);
                            }} className="form-input" /><p className="mt-1 text-xs text-slate-400">Maximum image size: {MAX_IMAGE_UPLOAD_MB} MB.</p></FormField>
                            <ModalFooter onCancel={() => setShowEdit(false)} onConfirm={handleSave} confirmText="Save" />
                        </form>
                    </ModalShell>
                )}
            </div>
        </DashboardLayout>
    );
}

export default Advertisements;
