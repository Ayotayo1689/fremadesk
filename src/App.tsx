import { useMemo, useRef, useState } from "react";
import "./App.css";
import { useMutation, useQuery } from "@apollo/client/react";
import { Activity, ArrowDownUp, ArrowLeft, ArrowRight, Bell, Check, ChevronLeft, ChevronRight, CircleHelp, Clock3, Command, FileText, Filter, Film, Headphones, LayoutGrid, List, LoaderCircle, LockKeyhole, MoreHorizontal, Plus, Search, ShieldCheck, Sparkles, Upload, Users, X } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CREATE_CONTENT, GET_CONTENT, GET_CONTENT_ITEM, GET_PERMISSIONS, GET_WORKSPACES, PUBLISH_CONTENT, UNPUBLISH_CONTENT, UPDATE_CONTENT } from "./graphql/queries";
import type { ContentItem, Permissions, Role, Workspace } from "./graphql/types";

type ContentResponse = { workspaceContent: { workspaceId: string; items: ContentItem[] } };
type WorkspacesResponse = { workspaces: Workspace[] };
type PermissionsResponse = { permissions: Permissions };
type ItemResponse = { contentItem: ContentItem | null };

const typeIcons = { Article: FileText, Video: Film, Podcast: Headphones };
function App() {
  const [workspaceId, setWorkspaceId] = useState("northstar");
  const [role, setRole] = useState<Role>("Owner");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All content");
  const [typeFilter, setTypeFilter] = useState("All types");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [view, setView] = useState<"list" | "grid">("list");
  const [demoTimeout, setDemoTimeout] = useState(false);
  const [uncertainResult, setUncertainResult] = useState(false);
  const [toast, setToast] = useState("");
  const [draftTitle, setDraftTitle] = useState("");
  const [draftVisibility, setDraftVisibility] = useState("Public");
  const [draftThumbnail, setDraftThumbnail] = useState("");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState<ContentItem["type"]>("Article");
  const [saving, setSaving] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const workspacesQuery = useQuery<WorkspacesResponse>(GET_WORKSPACES);
  const workspaces = workspacesQuery.data?.workspaces ?? [];
  const workspace = workspaces.find((item) => item.id === workspaceId) ?? workspaces[0];
  const contentQuery = useQuery<ContentResponse>(GET_CONTENT, { variables: { workspaceId }, fetchPolicy: "cache-and-network", errorPolicy: "all", notifyOnNetworkStatusChange: true });
  const content = contentQuery.data?.workspaceContent?.workspaceId === workspaceId ? contentQuery.data.workspaceContent.items : [];
  const permissionsQuery = useQuery<PermissionsResponse>(GET_PERMISSIONS, { variables: { workspaceId, role }, fetchPolicy: "cache-and-network" });
  const permissions = permissionsQuery.data?.permissions;
  const selected = content.find((item) => item.id === selectedId) ?? null;
  const detailQuery = useQuery<ItemResponse>(GET_CONTENT_ITEM, { variables: { workspaceId, contentId: selectedId ?? "" }, skip: !selectedId, fetchPolicy: "cache-and-network" });
  const detail = detailQuery.data?.contentItem?.workspaceId === workspaceId ? detailQuery.data.contentItem : selected;

  const [updateContent, updateState] = useMutation(UPDATE_CONTENT, { refetchQueries: ["GetWorkspaceContent", "GetContentItem"], awaitRefetchQueries: true });
  const [createContent, createState] = useMutation(CREATE_CONTENT, { refetchQueries: ["GetWorkspaceContent"], awaitRefetchQueries: true });
  const [publishContent, publishState] = useMutation(PUBLISH_CONTENT, { refetchQueries: ["GetWorkspaceContent", "GetContentItem"], awaitRefetchQueries: true });
  const [unpublishContent, unpublishState] = useMutation(UNPUBLISH_CONTENT, { refetchQueries: ["GetWorkspaceContent", "GetContentItem"], awaitRefetchQueries: true });

  const filteredContent = useMemo(() => content.filter((item) => {
    const matchesSearch = item.title.toLocaleLowerCase().includes(search.toLocaleLowerCase());
    const matchesStatus = statusFilter === "All content" || item.status === statusFilter;
    const matchesType = typeFilter === "All types" || item.type === typeFilter;
    return matchesSearch && matchesStatus && matchesType;
  }), [content, search, statusFilter, typeFilter]);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 4200);
  };

  const openDetail = (item: ContentItem) => {
    setSelectedId(item.id);
    setDraftTitle(item.title);
    setDraftVisibility(item.visibility);
    setDraftThumbnail(item.thumbnail);
  };

  const changeWorkspace = (id: string) => {
    setWorkspaceId(id);
    setSelectedId(null);
    setSearch("");
    setStatusFilter("All content");
    setTypeFilter("All types");
  };

  const saveMetadata = async () => {
    if (!detail) return;
    setSaving(true);
    try {
      await updateContent({ variables: { workspaceId, contentId: detail.id, title: draftTitle.trim(), visibility: draftVisibility, thumbnail: draftThumbnail, role } });
      showToast("Your changes have been saved.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not save changes.");
    } finally {
      setSaving(false);
    }
  };

  const createDraft = async () => {
    if (!newTitle.trim()) return;
    try {
      const result = await createContent({ variables: { workspaceId, title: newTitle.trim(), type: newType, role } });
      const created = result.data?.createContentDraft as ContentItem | undefined;
      if (!created) return;
      setCreateDialogOpen(false);
      setNewTitle("");
      openDetail(created);
      showToast("Draft created.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not create this draft.");
    }
  };

  const inviteTeammate = async () => {
    const inviteLink = `${window.location.origin}/invite?workspace=${encodeURIComponent(workspaceId)}`;
    try {
      await navigator.clipboard.writeText(inviteLink);
      showToast("Demo invite link copied to clipboard.");
    } catch {
      showToast(`Copy this demo invite link: ${inviteLink}`);
    }
  };

  const selectCoverImage = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast("Choose an image file for the cover.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setDraftThumbnail(reader.result);
        showToast("Cover selected. Save changes to apply it.");
      }
    };
    reader.onerror = () => showToast("Could not read this image.");
    reader.readAsDataURL(file);
  };

  const publish = async () => {
    if (!detail) return;
    try {
      await publishContent({ variables: { workspaceId, contentId: detail.id, role, timeoutAfterCommit: demoTimeout } });
      setDemoTimeout(false);
      showToast("Content published successfully.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not confirm the publish result.";
      if (demoTimeout && message.includes("uncertain")) showToast("Result uncertain. Check the content status before trying again.");
      else showToast(message);
      if (demoTimeout && message.includes("uncertain")) setUncertainResult(true);
      setDemoTimeout(false);
    }
  };

  const unpublish = async () => {
    if (!detail) return;
    try {
      await unpublishContent({ variables: { workspaceId, contentId: detail.id, role } });
      showToast("Content moved back to drafts.");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not unpublish this content.");
    }
  };

  const loading = contentQuery.loading && content.length === 0;
  const requestWorkspaceDelay = () => {
    sessionStorage.setItem("demo:slowNorthstar", "true");
    void contentQuery.refetch();
    showToast("Northstar’s next content request will be delayed by 2 seconds.");
  };

  const failNextContentRequest = () => {
    sessionStorage.setItem("demo:failContent", "true");
    void contentQuery.refetch();
  };

  const returnPartialContent = () => {
    sessionStorage.setItem("demo:partialContent", "true");
    void contentQuery.refetch();
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#home" aria-label="FrameDesk home"><span className="brand-mark"><span /><span /><span /></span><span>frame<span className="brand-light">desk</span></span><span className="brand-version">BETA</span></a>
        <Select value={workspaceId} onValueChange={changeWorkspace}>
          <SelectTrigger aria-label="Switch workspace" className="workspace-menu">
            <span className={`workspace-avatar ${workspace?.color ?? "violet"}`}>{workspace?.initials ?? "F"}</span>
            <span className="workspace-copy"><span className="eyebrow">WORKSPACE</span><strong>{workspace?.name ?? "Loading…"}</strong></span>
          </SelectTrigger>
          <SelectContent align="start" className="select-dropdown">{workspaces.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
        </Select>
        <div className="nav-label">WORKSPACE</div>
        <nav className="main-nav" aria-label="Main navigation">
          <a href="#overview" className="nav-link"><LayoutGrid size={17} /> Overview</a>
          <a href="#content" className="nav-link active"><FileText size={17} /> Content <span className="nav-count">{workspace?.itemCount ?? 0}</span></a>
          <a href="#team" className="nav-link"><Users size={17} /> Team</a>
          <a href="#activity" className="nav-link"><Activity size={17} /> Activity</a>
        </nav>
        <div className="sidebar-spacer" />
        <section className="usage-card"><div className="usage-heading"><span>Storage used</span><span>68%</span></div><div className="usage-track"><span /></div><p>6.8 GB of 10 GB used</p><a href="#plans">Manage plan <ArrowRight size={13} /></a></section>
        <Button className="profile-row" variant="ghost" type="button"><Avatar className="profile-avatar"><AvatarFallback>AC</AvatarFallback></Avatar><span className="profile-copy"><strong>Alex Carter</strong><small>alex@northstar.co</small></span><MoreHorizontal size={17} /></Button>
      </aside>

      <main className="main-content">
        <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>Content</strong></div><div className="topbar-actions"><span className="saved-indicator"><span /> All changes saved</span><Button type="button" variant="ghost" size="icon" className="icon-button" aria-label="Help"><CircleHelp size={18} /></Button><Button type="button" variant="ghost" size="icon" className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><i /></Button><Avatar className="top-avatar"><AvatarFallback>AC</AvatarFallback></Avatar></div></header>

        <div className="page-wrap">
          <div className="page-intro"><div><div className="overline"><span className="overline-line" /> YOUR LIBRARY</div><h1>Content</h1><p className="page-subtitle">Create, organize and publish your stories.</p></div><div className="intro-actions"><div className="role-control"><ShieldCheck size={16} /><span>Viewing as</span><Select value={role} onValueChange={(value) => setRole(value as Role)}><SelectTrigger className="role-trigger" aria-label="Simulate role"><SelectValue /></SelectTrigger><SelectContent className="select-dropdown">{(["Owner", "Editor", "Viewer"] as Role[]).map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}</SelectContent></Select></div>{permissions?.edit && <Button className="button button-primary" type="button" onClick={() => setCreateDialogOpen(true)}><Plus size={17} /> New content</Button>}</div></div>

          <Card className="summary-strip"><div className="summary-item"><span className="summary-icon purple"><FileText size={18} /></span><div><strong>{workspace?.itemCount ?? content.length}</strong><span>Total content</span></div></div><Separator orientation="vertical" className="summary-divider" /><div className="summary-item"><span className="summary-icon green"><Check size={18} /></span><div><strong>{content.filter((item) => item.status === "Published").length}</strong><span>Published</span></div></div><Separator orientation="vertical" className="summary-divider" /><div className="summary-item"><span className="summary-icon amber"><Clock3 size={18} /></span><div><strong>{content.filter((item) => item.status === "Draft").length}</strong><span>In progress</span></div></div><div className="summary-spacer" /><div className="summary-note"><Sparkles size={16} /> <span>Your next great story starts here.</span></div></Card>

          <Card className="content-section" role="region" aria-labelledby="content-heading"><div className="section-heading"><div><h2 id="content-heading">All content <Badge variant="secondary" className="section-total">{filteredContent.length}</Badge></h2><p>A home for everything you’re creating.</p></div><Button className="button button-secondary invite-button" variant="outline" type="button" onClick={() => void inviteTeammate()}><Users size={16} /> Invite a teammate</Button></div>
            <div className="toolbar"><label className="search-box"><Search size={19} /><Input className="search-input" aria-label="Search content" placeholder="Search by title…" value={search} onChange={(event) => setSearch(event.target.value)} /><kbd>⌘ K</kbd></label><div className="toolbar-right"><div className="filter-select"><Filter size={17} /><Select value={statusFilter} onValueChange={setStatusFilter}><SelectTrigger className="filter-trigger" aria-label="Filter by status"><SelectValue /></SelectTrigger><SelectContent className="select-dropdown">{["All content", "Published", "Draft", "Scheduled"].map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div><div className="filter-select type-select"><Select value={typeFilter} onValueChange={setTypeFilter}><SelectTrigger className="filter-trigger" aria-label="Filter by type"><SelectValue /></SelectTrigger><SelectContent className="select-dropdown">{["All types", "Article", "Video", "Podcast"].map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div><Separator orientation="vertical" className="toolbar-separator" /><Button type="button" aria-label="List view" variant="ghost" size="icon" className={`view-toggle ${view === "list" ? "selected" : ""}`} onClick={() => setView("list")}><List size={18} /></Button><Button type="button" aria-label="Grid view" variant="ghost" size="icon" className={`view-toggle ${view === "grid" ? "selected" : ""}`} onClick={() => setView("grid")}><LayoutGrid size={18} /></Button></div></div>

            <div className="placeholder-controls"><Button variant="outline" size="sm" type="button" onClick={failNextContentRequest}>Fail next content request</Button><Button variant="outline" size="sm" type="button" onClick={returnPartialContent}>Return partial content</Button></div>
            <div className={`content-table ${view === "grid" ? "grid-view" : ""}`}>
              {contentQuery.error && content.length === 0 && <div className="query-warning" role="alert"><strong>Content could not be loaded.</strong><span>{contentQuery.error.message}</span><Button variant="outline" size="sm" type="button" onClick={() => void contentQuery.refetch()}>Retry</Button></div>}
              {contentQuery.error && content.length > 0 && <div className="query-warning" role="alert"><strong>Some content could not be loaded.</strong><span>{contentQuery.error.message}</span><Button variant="outline" size="sm" type="button" onClick={() => void contentQuery.refetch()}>Retry</Button></div>}
              {view === "list" && <div className="table-header"><span>CONTENT <ArrowDownUp size={12} /></span><span>STATUS</span><span>VISIBILITY</span><span>LAST UPDATED <ArrowDownUp size={12} /></span><span /></div>}
              {loading ? <div className="empty-state"><LoaderCircle className="spin" size={24} /><strong>Gathering your stories</strong><span>Loading content for this workspace…</span></div> : contentQuery.error && content.length === 0 ? <div className="empty-state"><strong>We couldn’t load this workspace.</strong><span>{contentQuery.error.message}</span><Button variant="outline" className="button button-secondary" type="button" onClick={() => void contentQuery.refetch()}>Try again</Button></div> : filteredContent.length === 0 ? <div className="empty-state"><Search size={24} /><strong>No content found</strong><span>Try changing your search or filters.</span><Button variant="outline" className="button button-secondary" type="button" onClick={() => { setSearch(""); setStatusFilter("All content"); setTypeFilter("All types"); }}>Clear filters</Button></div> : filteredContent.map((item) => <ContentRow key={item.id} item={item} grid={view === "grid"} onOpen={() => openDetail(item)} />)}
            </div>
            <div className="table-footer"><span>Showing <strong>{filteredContent.length ? 1 : 0}–{filteredContent.length}</strong> of <strong>{filteredContent.length}</strong> items</span><div className="pagination"><Button variant="outline" size="icon" type="button" aria-label="Previous page" disabled><ChevronLeft size={16} /></Button><Button variant="secondary" size="icon" type="button" aria-label="Current page" className="page-current">1</Button><Button variant="outline" size="icon" type="button" aria-label="Next page" disabled><ChevronRight size={16} /></Button></div></div>
          </Card>

            <Card className="demo-panel"><div className="demo-title"><span className="demo-icon"><Command size={17} /></span><div><strong>Review scenarios</strong><span>Try a production edge case</span></div></div><div className="demo-controls"><Button variant="outline" size="sm" type="button" onClick={requestWorkspaceDelay}><Clock3 size={15} /> Slow workspace A</Button><Button variant="outline" size="sm" type="button" className={demoTimeout ? "demo-active" : ""} onClick={() => { setDemoTimeout(!demoTimeout); showToast(demoTimeout ? "Timeout demo turned off." : "Next publish commits, then times out. Check status before retrying."); }}><Activity size={15} /> {demoTimeout ? "Timeout armed" : "Publish timeout"}</Button><Button variant="outline" size="sm" type="button" onClick={() => { sessionStorage.setItem("demo:rejectEdit", "true"); showToast("Next metadata save will be rejected by the server."); }}><LockKeyhole size={15} /> Revoke edit access</Button><Button variant="outline" size="sm" type="button" onClick={() => { sessionStorage.setItem("demo:rejectPublish", "true"); showToast("The server will reject the next publish while your Owner UI remains active."); }}><ShieldCheck size={15} /> Revoke publish access</Button></div><Button variant="ghost" size="sm" className="demo-reset" type="button" onClick={() => { sessionStorage.removeItem("demo:slowNorthstar"); sessionStorage.removeItem("demo:rejectEdit"); sessionStorage.removeItem("demo:rejectPublish"); setDemoTimeout(false); setUncertainResult(false); showToast("Demo scenarios reset."); }}>Reset demos</Button></Card>
        </div>
      </main>

      <Dialog open={Boolean(selectedId)} onOpenChange={(open) => { if (!open) setSelectedId(null); }}><DialogContent className="detail-panel"><DialogTitle className="sr-only">{detail?.title ?? "Content details"}</DialogTitle><div className="detail-top"><div className="detail-breadcrumb"><DialogClose asChild><Button variant="outline" size="icon" aria-label="Close details"><ArrowLeft size={17} /></Button></DialogClose><span>All content</span><ChevronRight size={14} /><span>Details</span></div></div>
          {detailQuery.loading && !detail ? <div className="detail-loading"><LoaderCircle className="spin" /></div> : detail ? <><div className="detail-image" style={{ backgroundImage: `linear-gradient(180deg, transparent 55%, rgba(20, 18, 26, .25)), url(${detail.thumbnail})` }}><Badge variant="secondary" className="image-chip">{detail.type}</Badge><Button variant="outline" type="button" aria-label="Upload new cover" className="image-upload" onClick={() => showToast("Cover image upload is not connected in this assessment.")}><Upload size={15} /> Change cover</Button></div><div className="detail-body"><div className="detail-kicker">{detail.type.toUpperCase()} <span>·</span> CREATED BY {detail.author.toUpperCase()}</div><h2 id="detail-title">{detail.title}</h2><p className="detail-summary">{detail.summary}</p><div className="detail-status-row"><StatusBadge status={detail.status} /><Badge variant="outline" className={`processing-badge ${detail.processing.toLowerCase()}`}><span /> {detail.processing === "Ready" ? "Ready to publish" : detail.processing === "Processing" ? "Processing video" : "Processing failed"}</Badge></div>
            <Separator className="detail-divider" /><div className="detail-field"><Label htmlFor="content-title">Title</Label><Input id="content-title" value={draftTitle} onChange={(event) => setDraftTitle(event.target.value)} disabled={!permissions?.edit} /></div><div className="detail-field"><Label htmlFor="content-visibility">Visibility</Label><Select value={draftVisibility} onValueChange={setDraftVisibility} disabled={!permissions?.edit}><SelectTrigger className="visibility-trigger" id="content-visibility"><SelectValue /></SelectTrigger><SelectContent className="select-dropdown"><SelectItem value="Public">Public</SelectItem><SelectItem value="Members only">Members only</SelectItem></SelectContent></Select></div><div className="detail-meta"><div><span>Last updated</span><strong>{detail.updatedAt}</strong></div><div><span>Workspace</span><strong>{workspace?.name}</strong></div></div>
            {detail.processing !== "Ready" && detail.status !== "Published" && <div className="notice notice-processing"><Clock3 size={16} /><span><strong>Still processing</strong>This video needs to finish processing before it can be published.</span></div>}
              {uncertainResult && <div className="notice notice-uncertain"><Activity size={17} /><span><strong>Publish result needs confirmation</strong>The connection timed out after the server processed your request. Check the latest status before taking another action.</span><Button variant="outline" size="sm" type="button" onClick={async () => { await contentQuery.refetch(); await detailQuery.refetch(); setUncertainResult(false); showToast("Latest content status received from the server."); }}>Check status</Button></div>}
              {(publishState.error || unpublishState.error || updateState.error) && <div className="notice notice-error"><LockKeyhole size={16} /><span><strong>Action wasn’t completed</strong>{(publishState.error ?? unpublishState.error ?? updateState.error)?.message}</span></div>}
            <div className="detail-actions">{permissions?.edit && <Button variant="outline" className="button button-secondary save-button" type="button" disabled={saving || !draftTitle.trim() || (draftTitle === detail.title && draftVisibility === detail.visibility)} onClick={() => void saveMetadata()}>{saving ? <LoaderCircle className="spin" size={16} /> : <Check size={16} />} Save changes</Button>}{permissions?.publish && detail.status !== "Published" && <Button className="button button-primary" type="button" disabled={publishState.loading || detail.processing !== "Ready"} onClick={() => void publish()}>{publishState.loading ? <LoaderCircle className="spin" size={16} /> : <Upload size={16} />} Publish</Button>}{permissions?.unpublish && detail.status === "Published" && <Button variant="outline" className="button button-secondary" type="button" disabled={unpublishState.loading} onClick={() => void unpublish()}>{unpublishState.loading ? <LoaderCircle className="spin" size={16} /> : <ArrowLeft size={16} />} Unpublish</Button>}{!permissions?.edit && <span className="permission-hint"><LockKeyhole size={16} /> {role} access is read-only</span>}</div>
          </div></> : <div className="detail-loading">Content is unavailable in this workspace.</div>}
        </DialogContent></Dialog>
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}><DialogContent className="create-dialog"><DialogTitle>Create a draft</DialogTitle><div className="detail-field"><Label htmlFor="new-draft-title">Title</Label><Input id="new-draft-title" placeholder="Give this draft a title" value={newTitle} onChange={(event) => setNewTitle(event.target.value)} /></div><div className="detail-field"><Label htmlFor="new-draft-type">Content type</Label><Select value={newType} onValueChange={(value) => setNewType(value as ContentItem["type"])}><SelectTrigger id="new-draft-type"><SelectValue /></SelectTrigger><SelectContent className="select-dropdown">{(["Article", "Video", "Podcast"] as ContentItem["type"][]).map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}</SelectContent></Select></div><div className="create-actions"><Button variant="outline" type="button" onClick={() => setCreateDialogOpen(false)}>Cancel</Button><Button className="button button-primary" type="button" disabled={!newTitle.trim() || createState.loading} onClick={() => void createDraft()}>{createState.loading ? <LoaderCircle className="spin" size={16} /> : <Plus size={16} />} Create draft</Button></div></DialogContent></Dialog>
      {toast && <div className="toast" role="status"><Check size={17} /><span>{toast}</span><Button variant="ghost" size="icon" aria-label="Dismiss notification" onClick={() => setToast("")}><X size={15} /></Button></div>}
    </div>
  );
}

function ContentRow({ item, grid, onOpen }: { item: ContentItem; grid: boolean; onOpen: () => void }) {
  const Icon = typeIcons[item.type];
  return <Button variant="ghost" className={`content-row ${grid ? "content-card" : ""}`} type="button" onClick={onOpen} aria-label={`View ${item.title}`}><span className="content-main"><span className="content-thumb" style={{ backgroundImage: `url(${item.thumbnail})` }}><Badge variant="secondary" className={`type-chip ${item.type.toLowerCase()}`}><Icon size={13} />{item.type}</Badge></span><span className="content-title-wrap"><strong>{item.title}</strong><span><Avatar className="author-avatar"><AvatarFallback>{item.author.split(" ").map((part) => part[0]).join("")}</AvatarFallback></Avatar>{item.author}</span></span></span><span className="mobile-meta-label">Status</span><span><StatusBadge status={item.status} /></span><span className="mobile-meta-label">Visibility</span><span className="visibility-cell">{item.visibility === "Public" ? <span className="visibility-dot" /> : <LockKeyhole size={15} />}{item.visibility}</span><span className="updated-cell">{item.updatedAt}<MoreHorizontal size={17} /></span><span className="grid-arrow"><ArrowRight size={17} /></span></Button>;
}

function StatusBadge({ status }: { status: ContentItem["status"] }) {
  return <Badge variant="outline" className={`status-badge ${status.toLowerCase()}`}><span />{status}</Badge>;
}

export default App;
