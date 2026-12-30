import { needsImage, useMainImageStatus } from "./useMainImageStatus";
import { storeProductPreviews } from '@/lib/storeProductPreviews';
import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Pencil, Trash2, Upload, Search, X, Save, Image as ImageIcon, Video, Eye, EyeOff, Sparkles, Percent, CheckSquare, Square, RefreshCw, Radio, FolderTree, ListPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { getProductImage } from "@/lib/productImage";
import {
  invalidateAllProductQueries,
  isProductHidden,
  parseHiddenIds,
} from "@/lib/productVisibility";
import { parseProtocols } from "@/lib/protocolIcon";
import { ProtocolSelector, detectProtocolFromName } from "@/components/admin/ProtocolSelector";
import { ProductDependenciesEditor } from "@/components/admin/ProductDependenciesEditor";
import { ProductGalleryEditor } from "@/components/admin/ProductGalleryEditor";
import {
  inferImageMimeType,
  normalizeProductGallery,
  replacePrimaryImageInGallery,
} from "@/lib/productGallery";
import {
  DEPENDENCIES_SITE_INFO_SECTION,
  parseManualDependencies,
  type ProductDependencyRecord,
} from "@/lib/productDependencies";
import { CairoSourcesViewer } from "@/components/admin/CairoSourcesViewer";
import { cairoSupplierService } from "@/data/cairoSupplierService";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Building2, ShieldCheck, CheckCircle2, XCircle, AlertTriangle, ExternalLink } from "lucide-react";
import { matchSlugsToProducts, sortCategories } from "@/lib/categories";

interface Props {
  adminToken: string;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  description_ar?: string | null;
  price: number;
  original_price: number | null;
  category_id: string | null;
  brand: string | null;
  protocol: string | null;
  image_url: string | null;
  images?: string[] | null;
  stock: number;
  featured: boolean | null;
  is_published?: boolean;
  video_url: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  seo_keywords?: string[] | null;
  tags?: string[] | null;
  specifications?: Record<string, any> | null;
}

interface Category {
  id: string;
  name: string;
  slug: string;
  sort_order?: number;
  is_active?: boolean;
}

const blank: Partial<Product> = {
  name: "", slug: "", description: "", description_ar: "", price: 0, original_price: null,
  category_id: null, brand: "", protocol: "", image_url: "", images: [], stock: 10,
  featured: false, video_url: "", seo_title: "", seo_description: "",
  seo_keywords: [], tags: [],
};

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(",")[1] || "");
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

async function extractFunctionError(data: any, error: any): Promise<string> {
  if (data && typeof data.error === "string" && data.error.trim()) {
    return data.error.trim();
  }
  if (error?.context && typeof error.context.json === "function") {
    try {
      const errBody = await error.context.json();
      if (errBody && typeof errBody.error === "string" && errBody.error.trim()) {
        return errBody.error.trim();
      }
    } catch {
      // Ignore non-JSON error responses.
    }
  }
  if (error && typeof error.message === "string" && error.message.trim()) {
    return error.message.trim();
  }
  return "Operation failed";
}

export function ProductEditor({ adminToken }: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const descImageInputRef = useRef<HTMLInputElement>(null);
  const descTextareaRef = useRef<HTMLTextAreaElement>(null);
  const descArImageInputRef = useRef<HTMLInputElement>(null);
  const descArTextareaRef = useRef<HTMLTextAreaElement>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Partial<Product>>(blank);
  const [editingDeps, setEditingDeps] = useState<ProductDependencyRecord[]>([]);
  const [depsLoading, setDepsLoading] = useState(false);
  const [depsDirty, setDepsDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [primaryClearedInInput, setPrimaryClearedInInput] = useState(false);
  const hiddenIdSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);
  const [uploading, setUploading] = useState(false);
  const [videoUploading, setVideoUploading] = useState(false);
  const [descImageUploading, setDescImageUploading] = useState(false);
  const [descArImageUploading, setDescArImageUploading] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [brandFilter, setBrandFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [protocolFilter, setProtocolFilter] = useState<string>("all");
  const [flagVersion, setFlagVersion] = useState(0);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [discountPct, setDiscountPct] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [visibleCount, setVisibleCount] = useState(50);
  const [pendingBulkCategory, setPendingBulkCategory] = useState<{ id: string | null; name: string } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<
    | { mode: "single"; product: Product }
    | { mode: "bulk"; products: Product[] }
    | null
  >(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [slugAssignOpen, setSlugAssignOpen] = useState(false);
  const [slugInputText, setSlugInputText] = useState("");
  const [slugTargetCategoryId, setSlugTargetCategoryId] = useState<string>("none");
  const [slugAssignBusy, setSlugAssignBusy] = useState(false);

  useEffect(() => {
    setVisibleCount(50);
  }, [search, brandFilter, categoryFilter, statusFilter, protocolFilter]);

  const fetchAllProducts = async () => {
    const pageSize = 1000;
    const rows: Product[] = [];
    for (let from = 0; ; from += pageSize) {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("updated_at", { ascending: false })
        .range(from, from + pageSize - 1);
      if (error) throw error;
      rows.push(...((data as any) ?? []));
      if (!data || data.length < pageSize) break;
    }
    return rows;
  };

  const refreshCategories = async () => {
    const { data, error } = await supabase
      .from("categories")
      .select("id, name, slug, sort_order, is_active")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });
    if (!error && data) {
      setCategories(sortCategories(data as Category[]));
    }
  };

  const effectiveHiddenIdSet = useMemo(() => {
    const set = new Set(hiddenIds);
    for (const p of products) {
      if (p.is_published === false) {
        set.add(p.id);
      }
    }
    return set;
  }, [hiddenIds, products]);

  const load = async () => {
    setLoading(true);
    try {
      const [p, { data: c }, { data: vizData }] = await Promise.all([
        fetchAllProducts(),
        supabase
          .from("categories")
          .select("id, name, slug, sort_order, is_active")
          .order("sort_order", { ascending: true })
          .order("name", { ascending: true }),
        supabase.from("site_info").select("value").eq("section", "products").eq("key", "hidden_ids").maybeSingle(),
      ]);
      setProducts(p ?? []);
      setCategories(sortCategories(((c as any) ?? []) as Category[]));
      setHiddenIds(parseHiddenIds(vizData?.value));
    } catch (e: any) {
      toast({
        title: "Failed to load products",
        description: e?.message || String(e),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const onCategoriesUpdated = () => { refreshCategories(); };
    window.addEventListener("azka-categories-updated", onCategoriesUpdated);
    return () => window.removeEventListener("azka-categories-updated", onCategoriesUpdated);
  }, []);

  const activeCategories = useMemo(
    () => sortCategories(categories.filter((c) => c.is_active !== false)),
    [categories]
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const slugPreview = useMemo(
    () => matchSlugsToProducts(slugInputText, products),
    [slugInputText, products]
  );

  const refreshMissingPhotos = async () => {
    setPhotoBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke('enhance-products', {
        body: { action: 'find-missing-images', batchSize: 8, token: adminToken },
      });
      if (error || !data?.success) throw new Error(data?.error || error?.message || 'Refresh failed');
      const results: any[] = data.results || [];
      const updated = results.filter((r) => r.success && r.image_updated).length;
      const failed = results.filter((r) => !r.success).length;
      toast({
        title: 'Photo refresh complete',
        description: `Updated ${updated} • Skipped ${failed}. Re-run to process more.`,
      });
      await load();
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Refresh failed', description: e?.message || String(e) });
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleVerifyAllValidImages = () => {
    const count = cairoSupplierService.verifyAllValidImages();
    setFlagVersion(v => v + 1);
    toast({
      title: 'Valid images verified',
      description: `Verified ${count} valid product images with confirmed HTTP 200 photos.`,
    });
  };

  const imageStatus = useMainImageStatus(products);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (brandFilter !== "all" && (p.brand ?? "") !== brandFilter) return false;
      if (categoryFilter === "uncategorized" && p.category_id) return false;
      if (categoryFilter !== "all" && categoryFilter !== "uncategorized" && p.category_id !== categoryFilter) return false;
      const audit = cairoSupplierService.getProductAudit(p.id);
      const isFlagged = cairoSupplierService.isWrongImageFlagged(p.id);
      const isVerified = imageStatus(p) === "VALID" && cairoSupplierService.isImageVerified(p.id);

      if (statusFilter === "flagged_wrong" && !isFlagged) return false;
      if (statusFilter === "verified" && !isVerified) return false;
      if (statusFilter === "unverified" && (isFlagged || isVerified)) return false;
      if (statusFilter === "valid" && imageStatus(p) !== "VALID") return false;
      if (statusFilter === "invalid_image" && !needsImage(imageStatus(p))) return false;
      if (statusFilter === "delete_candidate" && audit?.action_taken !== "DELETE_CANDIDATE") return false;
      if (statusFilter === "no_cairo" && (audit?.sources_count ?? 0) > 0) return false;

      if (protocolFilter !== "all") {
        const proto = (p.protocol ?? "").toLowerCase();
        if (protocolFilter === "wifi" && !/\bwi-?fi\b/.test(proto)) return false;
        if (protocolFilter === "zigbee" && !/\bzigbee\b/.test(proto)) return false;
        if (protocolFilter === "wifi_zigbee" && (!/\bwi-?fi\b/.test(proto) || !/\bzigbee\b/.test(proto))) return false;
        if (protocolFilter === "matter" && !/\bmatter\b/.test(proto)) return false;
        if (protocolFilter === "thread" && !/\bthread\b/.test(proto)) return false;
        if (protocolFilter === "bluetooth" && !/\b(bluetooth|ble)\b/.test(proto)) return false;
        if (protocolFilter === "none" && proto.trim() !== "") return false;
      }

      if (!q) return true;
      return p.name.toLowerCase().includes(q) ||
        (p.brand ?? "").toLowerCase().includes(q) ||
        (p.slug ?? "").toLowerCase().includes(q) ||
        (audit?.sku && audit.sku.toLowerCase().includes(q));
    });
  }, [products, search, brandFilter, categoryFilter, statusFilter, protocolFilter, flagVersion, imageStatus]);

  const allBrands = useMemo(
    () => Array.from(new Set(products.map((p) => p.brand).filter(Boolean))).sort() as string[],
    [products],
  );

  const visibleSlice = filtered;
  const allVisibleSelected = visibleSlice.length > 0 && visibleSlice.every((p) => selectedIds.has(p.id));

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };
  const toggleSelectAllVisible = () => {
    const next = new Set(selectedIds);
    if (allVisibleSelected) visibleSlice.forEach((p) => next.delete(p.id));
    else visibleSlice.forEach((p) => next.add(p.id));
    setSelectedIds(next);
  };
  const clearSelection = () => setSelectedIds(new Set());

  const [bulkProgress, setBulkProgress] = useState<{ current: number; total: number } | null>(null);

  const bulkInvoke = async (body: any, successMsg: string) => {
    setBulkBusy(true);
    setBulkProgress(null);
    try {
      if (Array.isArray(body.ids) && body.ids.length > 40) {
        const allIds: string[] = body.ids;
        const BATCH_SIZE = 40;
        let processed = 0;
        setBulkProgress({ current: 0, total: allIds.length });

        for (let i = 0; i < allIds.length; i += BATCH_SIZE) {
          const chunk = allIds.slice(i, i + BATCH_SIZE);
          const { data, error } = await supabase.functions.invoke("admin-write", {
            headers: { Authorization: "Bearer " + adminToken },
            body: { ...body, ids: chunk, token: adminToken },
          });
          if (error || !data?.success) {
            throw new Error(await extractFunctionError(data, error));
          }
          processed += chunk.length;
          setBulkProgress({ current: processed, total: allIds.length });
        }
      } else {
        const { data, error } = await supabase.functions.invoke("admin-write", {
          headers: { Authorization: "Bearer " + adminToken },
          body: { ...body, token: adminToken },
        });
        if (error || !data?.success) {
          throw new Error(await extractFunctionError(data, error));
        }
      }
      toast({ title: successMsg });
      clearSelection();
      invalidateAllProductQueries(queryClient);
      window.dispatchEvent(new CustomEvent("azka-categories-updated"));
      await load();
    } catch (e: any) {
      toast({ title: "Bulk action failed", description: e.message, variant: "destructive" });
    } finally {
      setBulkBusy(false);
      setBulkProgress(null);
    }
  };

  const bulkDelete = () => {
    if (selectedIds.size === 0) return;
    const selectedProducts = products.filter((p) => selectedIds.has(p.id));
    if (selectedProducts.length === 0) return;
    setPendingDelete({ mode: "bulk", products: selectedProducts });
  };
  const bulkVisibility = (hidden: boolean) => {
    if (selectedIds.size === 0) return;
    bulkInvoke({ action: "bulk-set-visibility", ids: Array.from(selectedIds), hidden },
      hidden ? `Hidden ${selectedIds.size} products` : `Published ${selectedIds.size} products`);
  };
  const bulkFeature = (featured: boolean) => {
    if (selectedIds.size === 0) return;
    bulkInvoke({ action: "bulk-update-products", ids: Array.from(selectedIds), updates: { featured } },
      featured ? `Featured ${selectedIds.size} products` : `Unfeatured ${selectedIds.size} products`);
  };
  const bulkDiscount = () => {
    const pct = parseFloat(discountPct);
    if (!pct || pct <= 0 || pct >= 100) {
      toast({ title: "Enter discount % between 1 and 99", variant: "destructive" }); return;
    }
    bulkInvoke({ action: "bulk-apply-discount", ids: Array.from(selectedIds), mode: "discount", pct },
      `Applied ${pct}% off to ${selectedIds.size} products`);
  };
  const bulkResetDiscount = () =>
    bulkInvoke({ action: "bulk-apply-discount", ids: Array.from(selectedIds), mode: "reset" },
      `Reset prices for ${selectedIds.size} products`);

  const bulkSetProtocol = (proto: string) => {
    if (selectedIds.size === 0) return;
    const nextProto = proto.trim() ? proto.trim() : null;
    bulkInvoke(
      { action: "bulk-update-products", ids: Array.from(selectedIds), updates: { protocol: nextProto } },
      nextProto
        ? `Updated protocol to "${nextProto}" for ${selectedIds.size} products`
        : `Cleared protocol for ${selectedIds.size} products`
    );
  };

  const confirmBulkSetCategory = async () => {
    if (!pendingBulkCategory || selectedIds.size === 0) return;
    const target = pendingBulkCategory;
    setPendingBulkCategory(null);
    await bulkInvoke(
      {
        action: "bulk-update-products",
        ids: Array.from(selectedIds),
        updates: { category_id: target.id },
      },
      `Moved ${selectedIds.size} product(s) to "${target.name}"`
    );
  };

  const applyBulkSlugAssign = async () => {
    const matched = slugPreview.matched;
    if (matched.length === 0) {
      toast({ variant: "destructive", title: "No matching product slugs found" });
      return;
    }

    setSlugAssignBusy(true);
    try {
      const targetCategoryId = slugTargetCategoryId === "none" ? null : slugTargetCategoryId;
      const { data, error } = await supabase.functions.invoke("admin-write", {
        headers: { Authorization: "Bearer " + adminToken },
        body: {
          action: "bulk-assign-category-by-slug",
          token: adminToken,
          slugs: matched.map((p) => p.slug),
          category_id: targetCategoryId,
        },
      });
      if (error || !data?.success) {
        throw new Error(data?.error || error?.message || "Failed to assign category");
      }
      const catLabel = targetCategoryId
        ? categoryMap.get(targetCategoryId)?.name || "selected category"
        : "Uncategorized";
      toast({
        title: `Moved ${data.updatedCount ?? matched.length} product(s) to "${catLabel}"`,
        description:
          slugPreview.unmatched.length > 0
            ? `${slugPreview.unmatched.length} unmatched slug(s) were skipped.`
            : undefined,
      });
      setSlugAssignOpen(false);
      setSlugInputText("");
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product"] });
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      window.dispatchEvent(new CustomEvent("azka-categories-updated"));
      await load();
    } catch (e: any) {
      toast({
        title: "Bulk assign by slug failed",
        description: e.message,
        variant: "destructive",
      });
    } finally {
      setSlugAssignBusy(false);
    }
  };

  const bulkAutoDetectProtocols = async () => {
    if (selectedIds.size === 0) return;
    const selectedProducts = products.filter((p) => selectedIds.has(p.id));
    const groups: Record<string, string[]> = {};
    for (const p of selectedProducts) {
      const detected = detectProtocolFromName(p.name);
      if (!groups[detected]) groups[detected] = [];
      groups[detected].push(p.id);
    }

    setBulkBusy(true);
    try {
      for (const [detectedProto, ids] of Object.entries(groups)) {
        await supabase.functions.invoke("admin-write", {
          headers: { Authorization: "Bearer " + adminToken },
          body: { action: "bulk-update-products", ids, updates: { protocol: detectedProto || null } },
        });
      }
      toast({
        title: "Protocols auto-detected",
        description: `Updated protocols for ${selectedProducts.length} products per title keywords.`,
      });
      await load();
    } catch (e: any) {
      toast({ title: "Auto-detect bulk update failed", description: e.message, variant: "destructive" });
    } finally {
      setBulkBusy(false);
    }
  };

  const aiGenerateSEO = async () => {
    if (!editing.id) {
      toast({ title: "Save the product first to generate SEO", variant: "destructive" });
      return;
    }
    setAiBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("admin-write", {
        headers: { Authorization: "Bearer " + adminToken },
        body: { action: "ai-generate-seo", id: editing.id },
      });
      if (error || !data?.success) throw new Error(data?.error || error?.message || "Failed");
      setEditing((prev) => ({
        ...prev,
        seo_title: data.seo.seo_title,
        seo_description: data.seo.seo_description,
        seo_keywords: data.seo.seo_keywords,
        tags: data.seo.tags,
      }));
      toast({ title: "SEO generated" });
    } catch (e: any) {
      toast({ title: "AI SEO failed", description: e.message, variant: "destructive" });
    } finally {
      setAiBusy(false);
    }
  };

  const openNew = () => {
    refreshCategories();
    setPrimaryClearedInInput(false);
    setEditing({ ...blank, images: [] });
    setEditingDeps([]);
    setDepsLoading(false);
    setDepsDirty(false);
    setOpen(true);
  };
  const openEdit = (p: Product) => {
    refreshCategories();
    setPrimaryClearedInInput(false);
    const initialGallery = normalizeProductGallery(p.image_url, p.images);
    setEditing({
      ...p,
      image_url: initialGallery[0] ?? "",
      images: initialGallery,
    });
    setEditingDeps([]);
    setDepsDirty(false);
    setDepsLoading(true);
    setOpen(true);
    supabase
      .from("site_info")
      .select("value")
      .eq("section", DEPENDENCIES_SITE_INFO_SECTION)
      .eq("key", p.id)
      .maybeSingle()
      .then(
        ({ data }) => {
          setEditingDeps(parseManualDependencies(data?.value));
          setDepsLoading(false);
        },
        () => {
          setDepsLoading(false);
        },
      );
  };

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `manual/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const base64 = await fileToBase64(file);
      const { data, error } = await supabase.functions.invoke("admin-write", {
        headers: { Authorization: "Bearer " + adminToken },
        body: {
          action: "upload-file",
          bucket: "product-images",
          filename: path,
          base64,
          mimeType: inferImageMimeType(file),
        },
      });
      if (error || !data?.success) throw new Error(data?.error || error?.message || "Upload failed");
      const publicUrl=await storeProductPreviews(file,data.publicUrl,adminToken);
      setEditing((prev) => ({
        ...prev,
        image_url: publicUrl,
        images: replacePrimaryImageInGallery(prev.images ?? [], publicUrl),
      }));
      toast({ title: "Image uploaded" });
    } catch (e: any) {
      toast({ title: "Upload failed", description: e.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleVideoUpload = async (file: File) => {
    setVideoUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "mp4";
      const path = `manual/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const base64 = await fileToBase64(file);
      const { data, error } = await supabase.functions.invoke("admin-write", {
        headers: { Authorization: "Bearer " + adminToken },
        body: { action: "upload-file", bucket: "product-videos", filename: path, base64, mimeType: file.type },
      });
      if (error || !data?.success) throw new Error(data?.error || error?.message || "Upload failed");
      setEditing((prev) => ({ ...prev, video_url: data.publicUrl }));
      toast({ title: "Video uploaded" });
    } catch (e: any) {
      toast({ title: "Video upload failed", description: e.message, variant: "destructive" });
    } finally {
      setVideoUploading(false);
    }
  };

  const handleDescriptionImageUpload = async (file: File, targetField: "description" | "description_ar" = "description") => {
    const isAr = targetField === "description_ar";
    if (isAr) setDescArImageUploading(true);
    else setDescImageUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `manual/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const base64 = await fileToBase64(file);
      const { data, error } = await supabase.functions.invoke("admin-write", {
        headers: { Authorization: "Bearer " + adminToken },
        body: { action: "upload-file", bucket: "product-images", filename: path, base64, mimeType: file.type },
      });
      if (error || !data?.success) throw new Error(data?.error || error?.message || "Upload failed");

      const tag = `<img src="${data.publicUrl}" alt="">`;
      const ta = isAr ? descArTextareaRef.current : descTextareaRef.current;

      setEditing((prev) => {
        const cur = (prev[targetField] as string | null | undefined) ?? "";
        const start = ta && typeof ta.selectionStart === "number" ? ta.selectionStart : cur.length;
        const end = ta && typeof ta.selectionEnd === "number" ? ta.selectionEnd : cur.length;
        const nextDesc = cur.slice(0, start) + tag + cur.slice(end);
        setTimeout(() => {
          if (ta) {
            ta.focus();
            const newPos = start + tag.length;
            ta.setSelectionRange(newPos, newPos);
          }
        }, 0);
        return { ...prev, [targetField]: nextDesc };
      });

      toast({ title: isAr ? "Image inserted into Description (Arabic)" : "Image inserted into description" });
    } catch (e: any) {
      toast({ title: "Upload failed", description: e.message, variant: "destructive" });
    } finally {
      if (isAr) setDescArImageUploading(false);
      else setDescImageUploading(false);
    }
  };

  const save = async () => {
    if (!editing.name) {
      toast({ title: "Name required", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const isNew = !editing.id;
      const action = isNew ? "create-product" : "update-product";
      const normalizedProtocol =
        typeof editing.protocol === "string" && editing.protocol.trim() !== ""
          ? editing.protocol.trim()
          : null;
      const normalizedDescriptionAr =
        typeof editing.description_ar === "string" ? editing.description_ar : null;
      const normalizedBrand =
        typeof editing.brand === "string" && editing.brand.trim() !== ""
          ? editing.brand.trim()
          : null;
      const intendedSpecifications =
        editing.specifications && typeof editing.specifications === "object"
          ? editing.specifications
          : null;
      const typedPrimary = (editing.image_url ?? "").trim();
      const baseGallery = Array.isArray(editing.images)
        ? editing.images.map((u) => (u || "").trim()).filter(Boolean)
        : [];
      const intendedImages = typedPrimary
        ? replacePrimaryImageInGallery(baseGallery, typedPrimary)
        : primaryClearedInInput
        ? baseGallery.slice(1)
        : baseGallery;
      const intendedImageUrl = intendedImages[0] ?? null;
      const intendedVideoUrl =
        typeof editing.video_url === "string" && editing.video_url.trim() !== ""
          ? editing.video_url.trim()
          : null;
      const intendedCategoryId = editing.category_id ?? null;
      const payload = {
        ...editing,
        category_id: intendedCategoryId,
        protocol: normalizedProtocol,
        brand: normalizedBrand,
        description_ar: normalizedDescriptionAr,
        specifications: intendedSpecifications,
        image_url: intendedImageUrl,
        images: intendedImages,
        video_url: intendedVideoUrl,
      };

      const { data, error } = await supabase.functions.invoke("admin-write", {
        headers: { Authorization: "Bearer " + adminToken },
        body: isNew
          ? { action, product: payload, token: adminToken }
          : { action, id: editing.id, updates: payload, token: adminToken },
      });
      if (error || !data?.success) throw new Error(await extractFunctionError(data, error));

      const savedRow = data?.data;
      // Fallback: if the deployed admin-write edge function altered or stripped
      // any intended fields, persist them via backup-manager's service-role merge upsert.
      const needsDirectPersist =
        Boolean(savedRow?.id) &&
        (
          (savedRow.category_id ?? null) !== intendedCategoryId ||
          (savedRow.protocol ?? null) !== normalizedProtocol ||
          (savedRow.description_ar ?? null) !== normalizedDescriptionAr ||
          (savedRow.brand ?? null) !== normalizedBrand ||
          (savedRow.image_url ?? null) !== intendedImageUrl ||
          (savedRow.video_url ?? null) !== intendedVideoUrl ||
          JSON.stringify(savedRow.images ?? []) !== JSON.stringify(intendedImages) ||
          JSON.stringify(savedRow.specifications ?? null) !== JSON.stringify(intendedSpecifications)
        );
      if (needsDirectPersist) {
        const { data: bmData, error: bmErr } = await supabase.functions.invoke("backup-manager", {
          headers: { Authorization: "Bearer " + adminToken },
          body: {
            action: "restore-backup",
            token: adminToken,
            selectedTables: ["products"],
            mode: "merge",
            backupData: {
              tables: {
                products: [
                  {
                    ...savedRow,
                    category_id: intendedCategoryId,
                    protocol: normalizedProtocol,
                    description_ar: normalizedDescriptionAr,
                    brand: normalizedBrand,
                    image_url: intendedImageUrl,
                    images: intendedImages,
                    video_url: intendedVideoUrl,
                    specifications: intendedSpecifications,
                    updated_at: new Date().toISOString(),
                  },
                ],
              },
            },
          },
        });
        const bmTableErrors: string[] = bmData?.report?.products?.errors ?? [];
        if (bmErr || !bmData?.success || bmTableErrors.length > 0) {
          throw new Error(bmTableErrors[0] || bmData?.error || bmErr?.message || "Failed to persist product fields");
        }
      }

      // Clear any stale local image override for this product so saved primary photo renders live
      if (savedRow?.id) {
        try {
          const rawOverrides = localStorage.getItem("azka_admin_replaced_images");
          if (rawOverrides) {
            const parsed = JSON.parse(rawOverrides);
            if (parsed && parsed[savedRow.id]) {
              delete parsed[savedRow.id];
              localStorage.setItem("azka_admin_replaced_images", JSON.stringify(parsed));
            }
          }
        } catch {}
        invalidateAllProductQueries(queryClient);
        window.dispatchEvent(new CustomEvent("azka-categories-updated"));
      }

      if (savedRow?.id && (depsDirty || editingDeps.length > 0)) {
        const normalizedDeps = editingDeps.map((d, idx) => ({
          dependent_product_id: d.dependent_product_id,
          relation_type: d.relation_type,
          sort_order: idx,
          default_checked: Boolean(d.default_checked),
        }));
        const { data: depData, error: depErr } = await supabase.functions.invoke("admin-write", {
          headers: { Authorization: "Bearer " + adminToken },
          body: {
            action: "update-site-info",
            token: adminToken,
            entries: [
              {
                section: DEPENDENCIES_SITE_INFO_SECTION,
                key: savedRow.id,
                value: JSON.stringify(normalizedDeps),
              },
            ],
          },
        });
        if (depErr || !depData?.success) {
          throw new Error(depData?.error || depErr?.message || "Failed to save dependent products");
        }
        queryClient.invalidateQueries({ queryKey: ["product-dependencies-manual", savedRow.id] });
      }

      toast({ title: isNew ? "Product created" : "Product saved" });
      setOpen(false);
      await load();
    } catch (e: any) {
      toast({ title: "Save failed", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const del = (p: Product) => {
    setPendingDelete({ mode: "single", product: p });
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleteBusy(true);
    try {
      if (pendingDelete.mode === "single") {
        const target = pendingDelete.product;
        const { data, error } = await supabase.functions.invoke("admin-write", {
          headers: { Authorization: "Bearer " + adminToken },
          body: { action: "delete-product", id: target.id, token: adminToken },
        });
        if (error || !data?.success) {
          throw new Error(await extractFunctionError(data, error));
        }
        setSelectedIds((prev) => {
          if (!prev.has(target.id)) return prev;
          const next = new Set(prev);
          next.delete(target.id);
          return next;
        });
        setHiddenIds((prev) => prev.filter((id) => id !== target.id));
        setPendingDelete(null);
        invalidateAllProductQueries(queryClient);
        window.dispatchEvent(new CustomEvent("azka-categories-updated"));
        await load();
        toast({
          title: "Product deleted",
          description: `"${target.name}" was permanently deleted.`,
        });
      } else {
        const targetIds = pendingDelete.products.map((p) => p.id);
        const BATCH_SIZE = 40;
        let totalDeleted = 0;
        for (let i = 0; i < targetIds.length; i += BATCH_SIZE) {
          const chunk = targetIds.slice(i, i + BATCH_SIZE);
          const { data, error } = await supabase.functions.invoke("admin-write", {
            headers: { Authorization: "Bearer " + adminToken },
            body: { action: "bulk-delete-products", ids: chunk, token: adminToken },
          });
          if (error || !data?.success) {
            throw new Error(await extractFunctionError(data, error));
          }
          totalDeleted += Number(data?.deletedCount ?? chunk.length);
        }
        const removedSet = new Set(targetIds);
        setSelectedIds((prev) => {
          const next = new Set(prev);
          for (const id of targetIds) next.delete(id);
          return next;
        });
        setHiddenIds((prev) => prev.filter((id) => !removedSet.has(id)));
        setPendingDelete(null);
        invalidateAllProductQueries(queryClient);
        window.dispatchEvent(new CustomEvent("azka-categories-updated"));
        await load();
        toast({
          title: "Products deleted",
          description: `Permanently deleted ${totalDeleted} ${totalDeleted === 1 ? "product" : "products"}.`,
        });
      }
    } catch (e: any) {
      toast({
        title: "Delete failed",
        description: e?.message || String(e),
        variant: "destructive",
      });
    } finally {
      setDeleteBusy(false);
    }
  };

  const toggleVisibility = async (p: Product) => {
    setTogglingId(p.id);
    const isCurrentlyHidden = isProductHidden(p, hiddenIdSet);
    const nextHidden = !isCurrentlyHidden;
    try {
      const { data, error } = await supabase.functions.invoke("admin-write", {
        headers: { Authorization: "Bearer " + adminToken },
        body: {
          action: "bulk-set-visibility",
          ids: [p.id],
          hidden: nextHidden,
          token: adminToken,
        },
      });
      if (error || !data?.success) {
        throw new Error(await extractFunctionError(data, error));
      }
      if (Array.isArray(data?.hiddenIds)) {
        setHiddenIds(data.hiddenIds);
      } else {
        setHiddenIds((prev) =>
          nextHidden
            ? prev.includes(p.id)
              ? prev
              : [...prev, p.id]
            : prev.filter((id) => id !== p.id),
        );
      }
      setProducts((prev) =>
        prev.map((item) =>
          item.id === p.id ? { ...item, is_published: !nextHidden } : item,
        ),
      );
      invalidateAllProductQueries(queryClient);
      await load();
      toast({
        title: nextHidden ? "Product hidden" : "Product published",
        description: `"${p.name}" is now ${nextHidden ? "hidden from" : "visible in"} the public store.`,
      });
    } catch (e: any) {
      toast({ title: "Failed to update visibility", description: e?.message || String(e), variant: "destructive" });
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, brand, slug…" className="pl-9" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="Audit Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="flagged_wrong">⚠️ Wrong Images</SelectItem>
              <SelectItem value="verified">✅ Verified Images</SelectItem>
              <SelectItem value="unverified">🔍 Unverified Images</SelectItem>
              <SelectItem value="valid">Validated HTTP</SelectItem>
              <SelectItem value="invalid_image">❌ Invalid Images</SelectItem>
              <SelectItem value="delete_candidate">🗑️ Delete Candidates</SelectItem>
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-full sm:w-52"><SelectValue placeholder="Category" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="uncategorized">Uncategorized</SelectItem>
              {activeCategories.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
              {categories.filter((c) => c.is_active === false).map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name} (Inactive)</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={brandFilter} onValueChange={setBrandFilter}>
            <SelectTrigger className="w-full sm:w-44"><SelectValue placeholder="Brand" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All brands</SelectItem>
              {allBrands.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={protocolFilter} onValueChange={setProtocolFilter}>
            <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="Protocol" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Protocols</SelectItem>
              <SelectItem value="wifi">📶 Wi-Fi</SelectItem>
              <SelectItem value="zigbee">📻 Zigbee</SelectItem>
              <SelectItem value="wifi_zigbee">📶 + 📻 WiFi & Zigbee</SelectItem>
              <SelectItem value="matter">⚡ Matter</SelectItem>
              <SelectItem value="thread">🌊 Thread</SelectItem>
              <SelectItem value="bluetooth">🔵 Bluetooth</SelectItem>
              <SelectItem value="none">No Protocol</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={openNew}><Plus className="h-4 w-4 mr-2" />New Product</Button>
      </div>

      {/* Bulk action bar */}
      <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl border border-border bg-muted/30">
        <button onClick={toggleSelectAllVisible} className="flex items-center gap-2 text-sm font-medium">
          {allVisibleSelected ? <CheckSquare className="h-4 w-4 text-primary" /> : <Square className="h-4 w-4" />}
          Select all ({visibleSlice.length})
        </button>
        {selectedIds.size > 0 && (
          <Badge variant="secondary" className="ml-1">{selectedIds.size} selected</Badge>
        )}
        <div className="flex-1" />
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" className="text-emerald-600 border-emerald-500/40 hover:bg-emerald-500/10 font-medium" onClick={handleVerifyAllValidImages}>
            <CheckCircle2 className="h-4 w-4 mr-1 text-emerald-500" />
            Verify Valid Photos
          </Button>
          <Button size="sm" variant="outline" onClick={refreshMissingPhotos} disabled={photoBusy}>
            {photoBusy ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-1" />}
            Refresh missing photos
          </Button>
          <Input
            type="number" min="1" max="99" placeholder="%"
            value={discountPct} onChange={(e) => setDiscountPct(e.target.value)}
            className="w-20 h-9"
          />
          <Button size="sm" variant="outline" onClick={bulkDiscount}
            disabled={bulkBusy || selectedIds.size === 0 || !discountPct}>
            <Percent className="h-4 w-4 mr-1" />Discount
          </Button>
          <Button size="sm" variant="outline" onClick={bulkResetDiscount}
            disabled={bulkBusy || selectedIds.size === 0}>Reset price</Button>
          <Button size="sm" variant="outline" onClick={() => bulkVisibility(false)} disabled={bulkBusy || selectedIds.size === 0}>
            <Eye className="h-4 w-4 mr-1" />Publish
          </Button>
          <Button size="sm" variant="outline" onClick={() => bulkVisibility(true)} disabled={bulkBusy || selectedIds.size === 0}>
            <EyeOff className="h-4 w-4 mr-1" />Hide
          </Button>
          <Button size="sm" variant="outline" onClick={() => bulkFeature(true)} disabled={bulkBusy || selectedIds.size === 0}>
            ⭐ Feature
          </Button>
          <Button size="sm" variant="outline" onClick={() => bulkFeature(false)} disabled={bulkBusy || selectedIds.size === 0}>
            Unfeature
          </Button>

          {/* Bulk Category Action */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline" disabled={bulkBusy || selectedIds.size === 0} className="border-primary/40 text-foreground">
                <FolderTree className="h-4 w-4 mr-1 text-primary" /> Set Category
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64 max-h-80 overflow-y-auto">
              <DropdownMenuItem
                onClick={() => setPendingBulkCategory({ id: null, name: "Uncategorized" })}
                className="cursor-pointer text-muted-foreground"
              >
                — Uncategorized —
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {activeCategories.map((cat) => (
                <DropdownMenuItem
                  key={cat.id}
                  onClick={() => setPendingBulkCategory({ id: cat.id, name: cat.name })}
                  className="cursor-pointer"
                >
                  {cat.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              refreshCategories();
              setSlugAssignOpen(true);
            }}
            disabled={bulkBusy}
            className="gap-1"
          >
            <ListPlus className="h-4 w-4 text-primary" /> Bulk assign by slug
          </Button>

          {/* Bulk Protocol Action */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline" disabled={bulkBusy || selectedIds.size === 0} className="border-sky-500/40 text-sky-700 dark:text-sky-300">
                <Radio className="h-4 w-4 mr-1 text-sky-500" /> Set Protocol
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onClick={() => bulkSetProtocol('WiFi')} className="cursor-pointer">
                📶 Set to Wi-Fi
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => bulkSetProtocol('Zigbee')} className="cursor-pointer">
                📻 Set to Zigbee
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => bulkSetProtocol('WiFi / Zigbee')} className="cursor-pointer">
                📶 + 📻 Set to WiFi / Zigbee
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => bulkSetProtocol('Matter')} className="cursor-pointer">
                ⚡ Set to Matter
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => bulkSetProtocol('Thread')} className="cursor-pointer">
                🌊 Set to Thread
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => bulkSetProtocol('Bluetooth')} className="cursor-pointer">
                🔵 Set to Bluetooth
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => bulkSetProtocol('')} className="cursor-pointer text-muted-foreground">
                ❌ Clear Protocol
              </DropdownMenuItem>
              <DropdownMenuItem onClick={bulkAutoDetectProtocols} className="cursor-pointer font-semibold text-primary">
                ✨ Auto-detect from Titles
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button size="sm" variant="destructive" onClick={bulkDelete} disabled={bulkBusy || selectedIds.size === 0}>
            {bulkBusy && bulkProgress ? (
              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4 mr-1" />
            )}
            {bulkBusy && bulkProgress ? `Deleting (${bulkProgress.current}/${bulkProgress.total})...` : 'Delete'}
          </Button>
          {bulkBusy && <Loader2 className="h-4 w-4 animate-spin" />}
        </div>
      </div>

      {statusFilter === 'unverified' && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 text-sm">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
            <span>Viewing products with unverified images. You can automatically verify all valid HTTP 200 photos in one click.</span>
          </div>
          <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium" onClick={handleVerifyAllValidImages}>
            <CheckCircle2 className="h-4 w-4 mr-1" />
            Verify All Valid Images
          </Button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="animate-spin" /></div>
      ) : (
        <div className="border border-border rounded-xl overflow-hidden">
          <div className="max-h-[600px] overflow-y-auto divide-y divide-border">
            {filtered.slice(0, visibleCount).map((p) => {
              const isHidden = isProductHidden(p, hiddenIdSet);
              const isSelected = selectedIds.has(p.id);
              const audit = cairoSupplierService.getProductAudit(p.id);
              const sources = cairoSupplierService.getCairoSources(p.id);
              const isFlagged = cairoSupplierService.isWrongImageFlagged(p.id);
              const isVerified = imageStatus(p) === "VALID" && cairoSupplierService.isImageVerified(p.id);

              return (
                <div key={p.id} className={`flex items-center gap-3 p-3 hover:bg-muted/40 ${isSelected ? "bg-primary/5" : ""}`}>
                  <Checkbox
                    checked={isSelected}
                    onCheckedChange={() => toggleSelect(p.id)}
                    className="shrink-0"
                  />
                  <img
                    src={getProductImage(p as any)}
                    alt={p.name}
                    loading="lazy"
                    decoding="async"
                    className="w-14 h-14 rounded-lg object-contain p-1 bg-muted/30 border border-border/40 flex-shrink-0 cursor-pointer"
                    onClick={() => openEdit(p)}
                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = "/placeholder.svg"; }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium truncate cursor-pointer hover:underline" onClick={() => openEdit(p)}>{p.name}</p>
                      {isHidden ? (
                        <span className="text-xs bg-orange-500/10 text-orange-600 px-2 py-0.5 rounded-full shrink-0">Hidden</span>
                      ) : (
                        <span className="text-xs bg-green-500/10 text-green-600 px-2 py-0.5 rounded-full shrink-0">Published</span>
                      )}

                      {/* Active Protocol Badges */}
                      {parseProtocols(p.protocol).map((token) => {
                        const Icon = token.icon;
                        return (
                          <span
                            key={token.name}
                            className={`text-[10px] font-medium px-2 py-0.5 rounded-full flex items-center gap-1 ${token.bg} ${token.fg} shrink-0 shadow-xs`}
                            title={token.description}
                          >
                            <Icon className="w-2.5 h-2.5" />
                            {token.name}
                          </span>
                        );
                      })}
                      {(!p.protocol || p.protocol.trim() === '') && (
                        <span className="text-[10px] text-muted-foreground/60 px-1.5 py-0.5 border border-dashed rounded shrink-0">
                          No protocol
                        </span>
                      )}

                      {/* Honest Image Verification Status */}
                      {isFlagged ? (
                        <span className="text-[11px] bg-red-500/10 text-red-600 border border-red-500/30 px-2 py-0.5 rounded-full flex items-center gap-1 font-bold">
                          <AlertTriangle className="w-3 h-3 text-red-500" /> Flagged Wrong Image
                        </span>
                      ) : !needsImage(imageStatus(p)) && imageStatus(p) !== "VALID" ? (
                        <span className="text-xs text-muted-foreground">{imageStatus(p)}</span>
                      ) : isVerified ? (
                        <span className="text-[11px] bg-emerald-500/10 text-emerald-600 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1 font-medium">
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Verified Photo
                        </span>
                      ) : imageStatus(p) === 'VALID' ? (
                        <span className="text-[11px] bg-amber-500/10 text-amber-600 border border-amber-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-amber-500" /> Image loads · Unverified
                        </span>
                      ) : (
                        <span className="text-[11px] bg-red-500/10 text-red-600 px-2 py-0.5 rounded-full flex items-center gap-1 font-semibold">
                          <XCircle className="w-3 h-3" /> {imageStatus(p) === "MISSING" ? "Missing Image" : "Invalid Image"}
                        </span>
                      )}

                      {/* Flag / Unflag quick action */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isFlagged) {
                            cairoSupplierService.unflagWrongImage(p.id);
                          } else {
                            cairoSupplierService.flagWrongImage(p.id, 'Reported wrong image');
                          }
                          setFlagVersion(v => v + 1);
                        }}
                        className="text-[10px] text-muted-foreground hover:text-red-500 underline"
                      >
                        {isFlagged ? "Mark OK" : "Flag wrong"}
                      </button>

                      {/* Clickable Cairo Sources to open supplier details */}
                      {sources.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            openEdit(p);
                            setTimeout(() => {
                              const cairoTab = document.querySelector('[value="cairo"]') as HTMLButtonElement;
                              cairoTab?.click();
                            }, 60);
                          }}
                          className="text-[11px] bg-primary/10 text-primary hover:bg-primary/20 px-2 py-0.5 rounded-full flex items-center gap-1 cursor-pointer transition-colors"
                          title="Click to view full supplier intelligence"
                        >
                          <Building2 className="w-3 h-3" /> {sources.length} Cairo Sources
                          {audit?.lowest_cairo_price ? ` • min ${audit.lowest_cairo_price.toLocaleString()} EGP` : ''}
                          <ExternalLink className="w-2.5 h-2.5 opacity-60 ml-0.5" />
                        </button>
                      )}

                      {audit?.action_taken === 'DELETE_CANDIDATE' && (
                        <span className="text-[11px] bg-red-600 text-white px-2 py-0.5 rounded-full font-bold">
                          Delete Candidate
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate pt-0.5">
                      {p.category_id ? (categoryMap.get(p.category_id)?.name ?? "Category") : "Uncategorized"} • {p.brand || "No brand"} {audit?.sku ? `• SKU: ${audit.sku}` : ''} • {p.price} EGP • Stock: {p.stock}
                      {p.featured ? " • ⭐ Featured" : ""}
                    </p>
                  </div>
                  <button
                    onClick={() => toggleVisibility(p)}
                    disabled={togglingId === p.id}
                    className="shrink-0 text-muted-foreground hover:text-foreground disabled:opacity-50"
                    title={isHidden ? "Click to publish" : "Click to hide"}
                  >
                    {togglingId === p.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : isHidden ? (
                      <EyeOff className="h-4 w-4 text-orange-500" />
                    ) : (
                      <Eye className="h-4 w-4 text-green-600" />
                    )}
                  </button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`} title="Edit product"><Pencil className="h-4 w-4" /></Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => del(p)}
                    disabled={deleteBusy || bulkBusy}
                    aria-label={`Delete ${p.name}`}
                    title="Delete product"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              );
            })}
            {filtered.length === 0 && <p className="p-8 text-center text-muted-foreground">No products match.</p>}
            {visibleCount < filtered.length && (
              <div className="p-3 text-center bg-muted/20">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setVisibleCount((prev) => prev + 50)}
                >
                  Load More ({filtered.length - visibleCount} remaining)
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing.id ? "Edit Product" : "New Product"}</DialogTitle>
          </DialogHeader>

          <Tabs defaultValue="details" className="w-full">
            <TabsList className="grid grid-cols-2 mb-4">
              <TabsTrigger value="details">Product Details</TabsTrigger>
              <TabsTrigger value="cairo" className="flex items-center gap-1.5 font-medium">
                <Building2 className="w-4 h-4 text-primary" /> Sourcing, Live Sources & Sync
              </TabsTrigger>
            </TabsList>

            <TabsContent value="details">
              <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2 space-y-3">
              <div className="space-y-2">
                <Label>Image (Main)</Label>
                <div className="flex items-center gap-3">
                  <div className="w-24 h-24 rounded-lg bg-muted flex items-center justify-center overflow-hidden border border-border shrink-0">
                    {editing.image_url ? (
                      <img key={editing.image_url} src={editing.image_url} alt="" loading="lazy" decoding="async" className="w-full h-full object-contain p-1"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
                    ) : (
                      <ImageIcon className="h-8 w-8 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2 min-w-0">
                    <Input
                      value={editing.image_url ?? ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        const hasVal = val.trim().length > 0;
                        setPrimaryClearedInInput(!hasVal);
                        setEditing((prev) => ({
                          ...prev,
                          image_url: val,
                          images: hasVal
                            ? replacePrimaryImageInGallery(prev.images ?? [], val)
                            : prev.images,
                        }));
                      }}
                      onBlur={() => {
                        setPrimaryClearedInInput(false);
                        setEditing((prev) => {
                          if ((prev.image_url ?? "").trim()) return prev;
                          const nextList = prev.images ?? [];
                          if (nextList.length <= 1) {
                            return { ...prev, image_url: "", images: [] };
                          }
                          const promoted = nextList.slice(1);
                          return {
                            ...prev,
                            image_url: promoted[0] ?? "",
                            images: promoted,
                          };
                        });
                      }}
                      placeholder="https://… or upload"
                    />
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/gif,image/webp,image/avif,image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) handleImageUpload(f);
                      }}
                    />
                    <Button type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                      {uploading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Upload className="h-4 w-4 mr-2" />}
                      Upload
                    </Button>
                  </div>
                </div>
              </div>

              <ProductGalleryEditor
                images={editing.images ?? []}
                adminToken={adminToken}
                onChange={(nextGallery) => {
                  setPrimaryClearedInInput(false);
                  setEditing((prev) => ({
                    ...prev,
                    images: nextGallery,
                    image_url: nextGallery[0] ?? "",
                  }));
                }}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label>Name *</Label>
              <Input value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </div>

            <div className="space-y-2">
              <Label>Slug (auto if empty)</Label>
              <Input value={editing.slug ?? ""} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} />
            </div>

            <div className="space-y-2">
              <Label>Brand</Label>
              <Input value={editing.brand ?? ""} onChange={(e) => setEditing({ ...editing, brand: e.target.value })} />
            </div>

            <div className="space-y-2">
              <Label>Price (EGP) *</Label>
              <Input type="number" value={editing.price ?? 0} onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })} />
            </div>

            <div className="space-y-2">
              <Label>Original Price (EGP)</Label>
              <Input type="number" value={editing.original_price ?? ""} onChange={(e) => setEditing({ ...editing, original_price: e.target.value ? Number(e.target.value) : null })} />
            </div>

            <div className="space-y-2">
              <Label>Stock</Label>
              <Input type="number" value={editing.stock ?? 0} onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })} />
            </div>

            <div className="space-y-2 p-3 rounded-xl border border-border/70 bg-muted/20">
              <ProtocolSelector
                value={editing.protocol ?? ""}
                onChange={(val) => setEditing({ ...editing, protocol: val })}
                productName={editing.name ?? ""}
              />
            </div>

            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={editing.category_id ?? "none"} onValueChange={(v) => setEditing({ ...editing, category_id: v === "none" ? null : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— Uncategorized —</SelectItem>
                  {activeCategories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  {editing.category_id && !activeCategories.some((c) => c.id === editing.category_id) && categoryMap.get(editing.category_id) && (
                    <SelectItem value={editing.category_id}>
                      {categoryMap.get(editing.category_id)!.name} (Inactive)
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Video (YouTube, Vimeo URL or upload from computer)</Label>
              <div className="flex items-center gap-2">
                <Input
                  value={editing.video_url ?? ""}
                  onChange={(e) => setEditing({ ...editing, video_url: e.target.value })}
                  placeholder="https://youtube.com/… or upload ↓"
                  className="flex-1"
                />
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/ogg,video/quicktime"
                  className="hidden"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) handleVideoUpload(f); }}
                />
                <Button type="button" variant="outline" size="sm" onClick={() => videoInputRef.current?.click()} disabled={videoUploading}>
                  {videoUploading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Video className="h-4 w-4 mr-1" />}
                  Upload
                </Button>
              </div>
              {editing.video_url && /\.(mp4|webm|ogg|mov)(\?|$)/i.test(editing.video_url) && (
                <video src={editing.video_url} className="w-full rounded-lg mt-1 max-h-32" controls />
              )}
            </div>

            <div className="space-y-2 md:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <Label>Description</Label>
                <div>
                  <input
                    ref={descImageInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp,.jpg,.jpeg,.png,.gif,.webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) handleDescriptionImageUpload(f, "description");
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => descImageInputRef.current?.click()}
                    disabled={descImageUploading}
                  >
                    {descImageUploading ? (
                      <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                    ) : (
                      <ImageIcon className="h-4 w-4 mr-1.5" />
                    )}
                    Insert image / GIF
                  </Button>
                </div>
              </div>
              <Textarea
                ref={descTextareaRef}
                rows={12}
                value={editing.description ?? ""}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <Label>Description (Arabic)</Label>
                <div>
                  <input
                    ref={descArImageInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp,.jpg,.jpeg,.png,.gif,.webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) handleDescriptionImageUpload(f, "description_ar");
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => descArImageInputRef.current?.click()}
                    disabled={descArImageUploading}
                  >
                    {descArImageUploading ? (
                      <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                    ) : (
                      <ImageIcon className="h-4 w-4 mr-1.5" />
                    )}
                    Insert image / GIF
                  </Button>
                </div>
              </div>
              <Textarea
                ref={descArTextareaRef}
                dir="rtl"
                rows={12}
                value={editing.description_ar ?? ""}
                onChange={(e) => setEditing({ ...editing, description_ar: e.target.value })}
                placeholder="الوصف باللغة العربية (اختياري)..."
              />
            </div>

            <div className="flex items-center gap-3 md:col-span-2">
              <Switch checked={!!editing.featured} onCheckedChange={(v) => setEditing({ ...editing, featured: v })} />
              <Label>Featured on homepage</Label>
            </div>

            <ProductDependenciesEditor
              currentProductId={editing.id}
              allProducts={products}
              hiddenIds={effectiveHiddenIdSet}
              dependencies={editingDeps}
              loading={depsLoading}
              onChange={(next) => {
                setEditingDeps(next);
                setDepsDirty(true);
              }}
            />

            {/* SEO + Tags */}
            <div className="md:col-span-2 border-t border-border pt-4 mt-2">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" /> SEO & Tags
                </h3>
                <Button type="button" size="sm" variant="outline" onClick={aiGenerateSEO} disabled={aiBusy || !editing.id}>
                  {aiBusy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
                  Auto-fill with AI
                </Button>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="space-y-2 md:col-span-2">
                  <Label>SEO Title <span className="text-xs text-muted-foreground">(≤60 chars)</span></Label>
                  <Input
                    maxLength={70}
                    value={editing.seo_title ?? ""}
                    onChange={(e) => setEditing({ ...editing, seo_title: e.target.value })}
                    placeholder="Brand + Product + Benefit | AzkaSmart"
                  />
                  <p className="text-xs text-muted-foreground">{(editing.seo_title ?? "").length}/60</p>
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>SEO Description <span className="text-xs text-muted-foreground">(≤155 chars)</span></Label>
                  <Textarea
                    rows={2} maxLength={170}
                    value={editing.seo_description ?? ""}
                    onChange={(e) => setEditing({ ...editing, seo_description: e.target.value })}
                    placeholder="Compelling pitch with key benefit, 'Egypt', and a CTA."
                  />
                  <p className="text-xs text-muted-foreground">{(editing.seo_description ?? "").length}/155</p>
                </div>
                <div className="space-y-2">
                  <Label>SEO Keywords <span className="text-xs text-muted-foreground">(comma-separated)</span></Label>
                  <Input
                    value={(editing.seo_keywords ?? []).join(", ")}
                    onChange={(e) => setEditing({
                      ...editing,
                      seo_keywords: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                    })}
                    placeholder="smart switch, zigbee, egypt"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Tags <span className="text-xs text-muted-foreground">(comma-separated)</span></Label>
                  <Input
                    value={(editing.tags ?? []).join(", ")}
                    onChange={(e) => setEditing({
                      ...editing,
                      tags: e.target.value.split(",").map((s) => s.trim()).filter(Boolean),
                    })}
                    placeholder="lighting, energy-saving, premium"
                  />
                </div>
              </div>
            </div>

            {editing.id && (
              <div className="md:col-span-2 p-3 bg-muted/40 rounded-lg text-sm text-muted-foreground flex items-center gap-2">
                <Eye className="h-4 w-4" />
                To show/hide this product from customers, use the eye icon in the product list.
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="cairo" className="space-y-4">
          {editing.id ? (
            <CairoSourcesViewer 
              productId={editing.id} 
              productName={editing.name ?? ''} 
              currentPrice={editing.price ?? 0}
              currentStock={editing.stock ?? 10}
              currentDescription={editing.description ?? ''}
              brand={editing.brand ?? ''}
              protocol={editing.protocol ?? ''}
              onApplyPrice={(newPrice) => {
                setEditing(prev => ({ ...prev, price: newPrice }));
              }}
              onApplyStock={(newStock) => {
                setEditing(prev => ({ ...prev, stock: newStock }));
              }}
              onApplyDescription={(newDesc) => {
                setEditing(prev => ({ ...prev, description: newDesc }));
              }}
              onApplyDescriptionAr={(newDescAr) => {
                setEditing(prev => ({ ...prev, description_ar: newDescAr }));
              }}
            />
          ) : (
            <div className="py-8 text-center text-muted-foreground text-sm border border-dashed rounded-xl">
              Please save the product first before attaching Cairo supplier sources.
            </div>
          )}
        </TabsContent>
      </Tabs>

      <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}><X className="h-4 w-4 mr-2" />Cancel</Button>
            <Button onClick={save} disabled={saving || depsLoading}>
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Set Category Confirmation Dialog */}
      <Dialog open={!!pendingBulkCategory} onOpenChange={(o) => { if (!o) setPendingBulkCategory(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Category Update</DialogTitle>
            <DialogDescription>
              Move {selectedIds.size} selected {selectedIds.size === 1 ? "product" : "products"} to{" "}
              <strong className="text-foreground">"{pendingBulkCategory?.name}"</strong>?
              Only the category field will be updated; prices, stock, visibility, descriptions, and images remain unchanged.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingBulkCategory(null)} disabled={bulkBusy}>
              Cancel
            </Button>
            <Button onClick={confirmBulkSetCategory} disabled={bulkBusy}>
              {bulkBusy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <FolderTree className="h-4 w-4 mr-2" />}
              Apply to {selectedIds.size} product(s)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Assign Category by Slug Dialog */}
      <Dialog open={slugAssignOpen} onOpenChange={setSlugAssignOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Bulk Assign Category by Slug</DialogTitle>
            <DialogDescription>
              Paste product slugs (one per line), pick a target category, review matched and unmatched slugs, and apply. Only the category field changes.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="bulk-slug-category">Target Category</Label>
              <Select value={slugTargetCategoryId} onValueChange={setSlugTargetCategoryId}>
                <SelectTrigger id="bulk-slug-category">
                  <SelectValue placeholder="Choose target category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— Uncategorized —</SelectItem>
                  {activeCategories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="bulk-slug-textarea">Product Slugs (one per line)</Label>
              <Textarea
                id="bulk-slug-textarea"
                rows={6}
                value={slugInputText}
                onChange={(e) => setSlugInputText(e.target.value)}
                placeholder={"ezviz-h4-2k-outdoor-camera-with-colour-night-vision\neufy-indoor-cam-mini-2k-pan-tilt-camera"}
                className="font-mono text-xs"
              />
            </div>

            {slugInputText.trim().length > 0 && (
              <div className="rounded-xl border border-border bg-muted/30 p-3 space-y-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">Matched: {slugPreview.matched.length}</Badge>
                  <Badge variant={slugPreview.unmatched.length > 0 ? "destructive" : "outline"}>
                    Unmatched: {slugPreview.unmatched.length}
                  </Badge>
                </div>
                {slugPreview.matched.length > 0 && (
                  <div>
                    <p className="font-medium text-foreground mb-1">Matched products:</p>
                    <ul className="max-h-28 overflow-y-auto space-y-0.5 text-muted-foreground">
                      {slugPreview.matched.map((m) => (
                        <li key={m.id} className="truncate">
                          <span className="font-mono text-foreground">{m.slug}</span> — {m.name}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {slugPreview.unmatched.length > 0 && (
                  <div>
                    <p className="font-medium text-destructive mb-1">Unmatched slugs (will be skipped):</p>
                    <ul className="max-h-24 overflow-y-auto space-y-0.5 font-mono text-destructive">
                      {slugPreview.unmatched.map((u) => (
                        <li key={u}>{u}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSlugAssignOpen(false)} disabled={slugAssignBusy}>
              Cancel
            </Button>
            <Button
              onClick={applyBulkSlugAssign}
              disabled={slugAssignBusy || slugPreview.matched.length === 0}
            >
              {slugAssignBusy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <FolderTree className="h-4 w-4 mr-2" />}
              Apply ({slugPreview.matched.length} matched)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog (Single & Bulk) */}
      <AlertDialog
        open={!!pendingDelete}
        onOpenChange={(isOpen) => {
          if (!isOpen && !deleteBusy) setPendingDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingDelete?.mode === "single"
                ? "Delete product permanently?"
                : `Delete ${pendingDelete?.products.length ?? 0} selected products permanently?`}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-muted-foreground">
                {pendingDelete?.mode === "single" ? (
                  <p>
                    This will permanently remove{" "}
                    <strong className="text-foreground">"{pendingDelete.product.name}"</strong> from the
                    database and public storefront. This action cannot be undone.
                  </p>
                ) : pendingDelete?.mode === "bulk" ? (
                  <>
                    <p>
                      This will permanently remove{" "}
                      <strong className="text-foreground">{pendingDelete.products.length}</strong>{" "}
                      {pendingDelete.products.length === 1 ? "product" : "products"} from the database
                      and public storefront. This action cannot be undone.
                    </p>
                    <ul className="list-disc pl-5 space-y-0.5 text-xs text-foreground/80">
                      {pendingDelete.products.slice(0, 5).map((item) => (
                        <li key={item.id} className="truncate">
                          {item.name}
                        </li>
                      ))}
                      {pendingDelete.products.length > 5 && (
                        <li className="text-muted-foreground">
                          and {pendingDelete.products.length - 5} more…
                        </li>
                      )}
                    </ul>
                  </>
                ) : null}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteBusy}>Cancel</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteBusy}
              onClick={confirmDelete}
              data-testid="confirm-delete-products-btn"
            >
              {deleteBusy ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Deleting…
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  {pendingDelete?.mode === "single"
                    ? "Delete Permanently"
                    : `Delete ${pendingDelete?.products.length ?? 0} Products`}
                </>
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
