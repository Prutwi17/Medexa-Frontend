import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileSpreadsheet, ImagePlus, Pencil, Plus, Search, XCircle } from 'lucide-react';
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  Input,
  Modal,
  PageLoader,
  Select,
  Table,
  Tabs,
  Textarea,
  type TableColumn,
} from '@/components/ui';
import { useNotifications } from '@/components/ui/NotificationContext';
import { catalogApi } from '@/features/catalog/catalogApi';
import { useDebounce } from '@/hooks/useDebounce';
import { normalizeApiError } from '@/lib/errorHandler';
import type {
  CsvImportResult,
  MedicineApprovalStatus,
  PharmacyInventoryRecord,
  PharmacyMedicine,
} from '@/types/catalog';

type AdminMedTab = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'ALL' | 'INVENTORY';

interface CatalogFormState {
  categoryId: string;
  name: string;
  genericName: string;
  brand: string;
  strength: string;
  manufacturer: string;
  composition: string;
  dosageForm: string;
  packSize: string;
  description: string;
  mrpPrice: string;
  sellingPrice: string;
  prescriptionRequired: boolean;
}

const EMPTY_FORM: CatalogFormState = {
  categoryId: '',
  name: '',
  genericName: '',
  brand: '',
  strength: '',
  manufacturer: '',
  composition: '',
  dosageForm: 'Tablet',
  packSize: 'Strip of 10 tablets',
  description: '',
  mrpPrice: '',
  sellingPrice: '',
  prescriptionRequired: false,
};

export function AdminMedicinesPage() {
  const queryClient = useQueryClient();
  const { notify } = useNotifications();
  const [tab, setTab] = useState<AdminMedTab>('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(0);
  const debouncedSearch = useDebounce(searchInput, 250);

  const [rejectingMed, setRejectingMed] = useState<PharmacyMedicine | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingMed, setEditingMed] = useState<PharmacyMedicine | null>(null);
  const [form, setForm] = useState<CatalogFormState>(EMPTY_FORM);

  const [importOpen, setImportOpen] = useState(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [importResult, setImportResult] = useState<CsvImportResult | null>(null);

  const [imageTarget, setImageTarget] = useState<PharmacyMedicine | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: catalogApi.listAdminCategories,
  });

  const queueQuery = useQuery({
    queryKey: ['admin', 'medicines', tab, debouncedSearch, page],
    enabled: tab !== 'INVENTORY',
    queryFn: () =>
      catalogApi.listAdminMedicines({
        status: tab === 'ALL' ? undefined : (tab as MedicineApprovalStatus),
        q: debouncedSearch.trim() || undefined,
        page,
        size: 20,
      }),
  });

  const inventoryQuery = useQuery({
    queryKey: ['admin', 'medicines', 'inventory', debouncedSearch, page],
    enabled: tab === 'INVENTORY',
    queryFn: () =>
      catalogApi.listAdminInventory({
        q: debouncedSearch.trim() || undefined,
        page,
        size: 20,
      }),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, approved, reason }: { id: number; approved: boolean; reason?: string }) =>
      catalogApi.reviewMedicine(id, { approved, rejectionReason: reason }),
    onSuccess: (_, vars) => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'medicines'] });
      setRejectingMed(null);
      setRejectionReason('');
      notify({
        variant: vars.approved ? 'success' : 'info',
        title: vars.approved ? 'Medicine approved for catalog' : 'Medicine listing rejected',
      });
    },
    onError: (err) => notify({ variant: 'error', title: 'Review failed', message: normalizeApiError(err).message }),
  });

  const saveCentralMutation = useMutation({
    mutationFn: () => {
      const payload = {
        categoryId: Number(form.categoryId),
        name: form.name.trim(),
        genericName: form.genericName.trim() || undefined,
        brand: form.brand.trim(),
        strength: form.strength.trim() || undefined,
        manufacturer: form.manufacturer.trim(),
        composition: form.composition.trim(),
        dosageForm: form.dosageForm.trim(),
        packSize: form.packSize.trim(),
        description: form.description.trim() || undefined,
        mrpPrice: Number(form.mrpPrice),
        sellingPrice: Number(form.sellingPrice),
        prescriptionRequired: form.prescriptionRequired,
      };
      return editingMed
        ? catalogApi.updateAdminCentralMedicine(editingMed.id, payload)
        : catalogApi.createAdminCentralMedicine(payload);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'medicines'] });
      setFormOpen(false);
      setEditingMed(null);
      notify({
        variant: 'success',
        title: editingMed ? 'Central medicine updated' : 'Central medicine added',
      });
    },
    onError: (err) => notify({ variant: 'error', title: 'Save failed', message: normalizeApiError(err).message }),
  });

  const uploadImageMutation = useMutation({
    mutationFn: ({ medicineId, file }: { medicineId: number; file: File }) =>
      catalogApi.uploadAdminMedicineImage(medicineId, file, true),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'medicines'] });
      setImageTarget(null);
      notify({ variant: 'success', title: 'Product image uploaded' });
    },
    onError: (err) => notify({ variant: 'error', title: 'Upload failed', message: normalizeApiError(err).message }),
  });

  const importCsvMutation = useMutation({
    mutationFn: (file: File) => catalogApi.importAdminMedicinesCsv(file),
    onSuccess: (result) => {
      setImportResult(result);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'medicines'] });
      notify({
        variant: result.errorCount > 0 ? 'warning' : 'success',
        title: 'CSV Import Completed',
        message: `Imported ${result.importedCount}, skipped ${result.skippedDuplicatesCount} duplicates, ${result.errorCount} errors.`,
      });
    },
    onError: (err) => notify({ variant: 'error', title: 'CSV Import Failed', message: normalizeApiError(err).message }),
  });

  const openCreateModal = () => {
    setEditingMed(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categoriesQuery.data?.[0]?.id ? String(categoriesQuery.data[0].id) : '',
    });
    setFormOpen(true);
  };

  const openEditModal = (m: PharmacyMedicine) => {
    setEditingMed(m);
    setForm({
      categoryId: String(m.categoryId),
      name: m.name,
      genericName: m.genericName ?? '',
      brand: m.brand,
      strength: m.strength ?? '',
      manufacturer: m.manufacturer,
      composition: m.composition,
      dosageForm: m.dosageForm,
      packSize: m.packSize,
      description: m.description ?? '',
      mrpPrice: String(m.mrpPrice),
      sellingPrice: String(m.sellingPrice),
      prescriptionRequired: m.prescriptionRequired,
    });
    setFormOpen(true);
  };

  const handleSaveSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveCentralMutation.mutate();
  };

  const columns: TableColumn<PharmacyMedicine>[] = [
    {
      key: 'name',
      header: 'Medicine',
      isRowHeader: true,
      render: (m) => (
        <div>
          <p className="font-semibold text-ink-primary">{m.name}</p>
          <p className="text-xs font-normal text-ink-muted">
            {m.brand}
            {m.strength ? ` • ${m.strength}` : ''} • {m.composition}
          </p>
        </div>
      ),
    },
    { key: 'pharmacy', header: 'Source / Pharmacy', render: (m) => m.pharmacyName },
    { key: 'category', header: 'Category', render: (m) => m.categoryName },
    {
      key: 'price',
      header: 'Selling / MRP',
      align: 'right',
      render: (m) => <span className="tabular-nums">₹{m.sellingPrice.toFixed(2)} / ₹{m.mrpPrice.toFixed(2)}</span>,
    },
    {
      key: 'rx',
      header: 'Dispensing',
      render: (m) => <Badge variant={m.prescriptionRequired ? 'warning' : 'neutral'}>{m.prescriptionRequired ? 'Rx Required' : 'OTC'}</Badge>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (m) => (
        <div className="space-y-1">
          <Badge
            variant={
              m.approvalStatus === 'APPROVED'
                ? 'success'
                : m.approvalStatus === 'REJECTED'
                  ? 'danger'
                  : 'warning'
            }
          >
            {m.approvalStatus.replace('_', ' ')}
          </Badge>
          {m.rejectionReason && <p className="text-xs text-[#b42318]">{m.rejectionReason}</p>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (m) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="sm" variant="outline" leftIcon={<Pencil className="h-3.5 w-3.5" />} onClick={() => openEditModal(m)}>
            Edit
          </Button>
          <Button size="sm" variant="outline" leftIcon={<ImagePlus className="h-3.5 w-3.5" />} onClick={() => setImageTarget(m)}>
            Image
          </Button>
          <Button
            size="sm"
            variant="primary"
            leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
            disabled={m.approvalStatus === 'APPROVED'}
            onClick={() => reviewMutation.mutate({ id: m.id, approved: true })}
          >
            Approve
          </Button>
          <Button
            size="sm"
            variant="danger"
            leftIcon={<XCircle className="h-3.5 w-3.5" />}
            onClick={() => {
              setRejectingMed(m);
              setRejectionReason(m.rejectionReason ?? '');
            }}
          >
            Reject
          </Button>
        </div>
      ),
    },
  ];

  const inventoryColumns: TableColumn<PharmacyInventoryRecord>[] = [
    {
      key: 'medicineName',
      header: 'Medicine',
      isRowHeader: true,
      render: (inv) => (
        <div>
          <p className="font-semibold text-ink-primary">{inv.medicineName}</p>
          <p className="text-xs text-ink-muted">
            {inv.brand} {inv.strength ? `• ${inv.strength}` : ''} • {inv.packSize}
          </p>
        </div>
      ),
    },
    { key: 'pharmacyName', header: 'Pharmacy', render: (inv) => inv.pharmacyName },
    {
      key: 'sellingPrice',
      header: 'Selling / MRP',
      align: 'right',
      render: (inv) => <span className="tabular-nums">₹{inv.sellingPrice.toFixed(2)} / ₹{inv.mrpPrice.toFixed(2)}</span>,
    },
    {
      key: 'availableQuantity',
      header: 'Stock / Min',
      align: 'right',
      render: (inv) => (
        <span className="tabular-nums">
          {inv.availableQuantity} / {inv.minimumStock}
        </span>
      ),
    },
    {
      key: 'active',
      header: 'Status',
      render: (inv) => <Badge variant={inv.active ? 'success' : 'neutral'}>{inv.active ? 'Active' : 'Inactive'}</Badge>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink-primary">Medicines &amp; Inventory</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Manage central catalog medicines, CSV imports, approvals, and pharmacy inventory.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<FileSpreadsheet className="h-4 w-4" />}
            onClick={() => {
              setCsvFile(null);
              setImportResult(null);
              setImportOpen(true);
            }}
          >
            Import CSV
          </Button>
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
            Add Central Medicine
          </Button>
        </div>
      </div>

      <Card>
        <div className="max-w-md">
          <Input
            label="Search catalog & inventory"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(0);
            }}
            placeholder="Medicine, brand, composition, or pharmacy"
            leftAddon={<Search className="h-4 w-4" />}
          />
        </div>
      </Card>

      <Tabs<AdminMedTab>
        label="Medicine management tabs"
        value={tab}
        onChange={(nextTab) => {
          setTab(nextTab);
          setPage(0);
        }}
        options={[
          { value: 'ALL', label: 'All Medicines' },
          { value: 'PENDING_APPROVAL', label: 'Pending Approval' },
          { value: 'APPROVED', label: 'Approved Catalog' },
          { value: 'REJECTED', label: 'Rejected' },
          { value: 'INVENTORY', label: 'Pharmacy Inventory' },
        ]}
      />

      {tab === 'INVENTORY' ? (
        inventoryQuery.isLoading ? (
          <PageLoader message="Loading pharmacy inventory..." />
        ) : inventoryQuery.isError ? (
          <AlertBanner
            variant="error"
            title="Unable to load inventory"
            description={normalizeApiError(inventoryQuery.error).message}
          />
        ) : (
          <div className="space-y-4">
            <Table
              caption="Pharmacy inventory across central catalog"
              columns={inventoryColumns}
              data={inventoryQuery.data?.items ?? []}
              rowKey={(inv) => inv.id}
              emptyMessage="No pharmacy inventory records found."
            />
            {inventoryQuery.data?.pagination && inventoryQuery.data.pagination.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <span className="text-xs text-ink-secondary">
                  Page {inventoryQuery.data.pagination.page + 1} of {inventoryQuery.data.pagination.totalPages}
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!inventoryQuery.data.pagination.hasPrevious}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!inventoryQuery.data.pagination.hasNext}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        )
      ) : queueQuery.isLoading ? (
        <PageLoader message="Loading medicine catalog..." />
      ) : queueQuery.isError ? (
        <AlertBanner
          variant="error"
          title="Unable to load queue"
          description={normalizeApiError(queueQuery.error).message}
        />
      ) : (
        <div className="space-y-4">
          <Table
            caption="Central catalog and approval queue"
            columns={columns}
            data={queueQuery.data?.items ?? []}
            rowKey={(m) => m.id}
            emptyMessage="No medicine records in this view."
          />
          {queueQuery.data?.pagination && queueQuery.data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-ink-secondary">
                Page {queueQuery.data.pagination.page + 1} of {queueQuery.data.pagination.totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!queueQuery.data.pagination.hasPrevious}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!queueQuery.data.pagination.hasNext}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Central Medicine Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        size="lg"
        title={editingMed ? `Edit Medicine — ${editingMed.name}` : 'Add Central Catalog Medicine'}
        description="Central catalog items are immediately available for verified pharmacies to stock."
      >
        <form onSubmit={handleSaveSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Medicine Name"
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            />
            <Input
              label="Generic Name"
              value={form.genericName}
              onChange={(e) => setForm((p) => ({ ...p, genericName: e.target.value }))}
              placeholder="e.g. Paracetamol"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Select
              label="Category"
              required
              value={form.categoryId}
              onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
              options={(categoriesQuery.data ?? []).map((c) => ({
                value: String(c.id),
                label: c.name,
              }))}
            />
            <Input
              label="Brand"
              required
              value={form.brand}
              onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
            />
            <Input
              label="Strength"
              value={form.strength}
              onChange={(e) => setForm((p) => ({ ...p, strength: e.target.value }))}
              placeholder="e.g. 650 mg"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Manufacturer"
              required
              value={form.manufacturer}
              onChange={(e) => setForm((p) => ({ ...p, manufacturer: e.target.value }))}
            />
            <Input
              label="Dosage Form"
              required
              value={form.dosageForm}
              onChange={(e) => setForm((p) => ({ ...p, dosageForm: e.target.value }))}
            />
            <Input
              label="Pack Size"
              required
              value={form.packSize}
              onChange={(e) => setForm((p) => ({ ...p, packSize: e.target.value }))}
            />
          </div>

          <Input
            label="Active Composition"
            required
            value={form.composition}
            onChange={(e) => setForm((p) => ({ ...p, composition: e.target.value }))}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="MRP (₹)"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={form.mrpPrice}
              onChange={(e) => setForm((p) => ({ ...p, mrpPrice: e.target.value }))}
            />
            <Input
              label="Default Selling Price (₹)"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={form.sellingPrice}
              onChange={(e) => setForm((p) => ({ ...p, sellingPrice: e.target.value }))}
            />
          </div>

          <Textarea
            label="Product Description"
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
          />

          <label className="flex items-center gap-2.5 text-sm font-medium text-ink-primary cursor-pointer">
            <input
              type="checkbox"
              checked={form.prescriptionRequired}
              onChange={(e) => setForm((p) => ({ ...p, prescriptionRequired: e.target.checked }))}
              className="h-4 w-4 accent-brand-700"
            />
            <span>Requires Valid Prescription (Rx)</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveCentralMutation.isPending}>
              {editingMed ? 'Save Changes' : 'Create Medicine'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* CSV Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Bulk Import Medicines (CSV)"
        description="Upload a UTF-8 CSV with header: name,genericName,brand,strength,categorySlug,manufacturer,composition,dosageForm,packSize,mrpPrice,sellingPrice,prescriptionRequired,description"
      >
        <div className="space-y-4">
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => setCsvFile(e.target.files?.[0] ?? null)}
            className="block w-full text-sm text-ink-secondary"
          />
          {importResult && (
            <AlertBanner
              variant={importResult.errorCount > 0 ? 'warning' : 'success'}
              title={`Processed ${importResult.totalRows} rows`}
              description={`Imported: ${importResult.importedCount} • Skipped Duplicates: ${importResult.skippedDuplicatesCount} • Errors: ${importResult.errorCount}`}
            />
          )}
          {importResult && importResult.errors.length > 0 && (
            <ul className="max-h-40 overflow-y-auto rounded border border-border-subtle bg-surface-soft p-3 text-xs text-[#b42318] space-y-1">
              {importResult.errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setImportOpen(false)}>
              Close
            </Button>
            <Button
              disabled={!csvFile}
              loading={importCsvMutation.isPending}
              onClick={() => csvFile && importCsvMutation.mutate(csvFile)}
            >
              Upload &amp; Import
            </Button>
          </div>
        </div>
      </Modal>

      {/* Upload Product Image Modal */}
      <Modal
        open={Boolean(imageTarget)}
        onClose={() => setImageTarget(null)}
        title={`Upload Image — ${imageTarget?.name ?? ''}`}
      >
        {imageTarget && (
          <div className="space-y-4">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadImageMutation.mutate({ medicineId: imageTarget.id, file: f });
              }}
              className="block w-full text-sm text-ink-secondary"
            />
          </div>
        )}
      </Modal>

      {/* Medicine Rejection Modal */}
      <Modal
        open={Boolean(rejectingMed)}
        onClose={() => setRejectingMed(null)}
        title={`Reject Medicine — ${rejectingMed?.name ?? ''}`}
        description="Provide a clear compliance or catalog reason so the pharmacy can correct and resubmit."
      >
        {rejectingMed && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              reviewMutation.mutate({
                id: rejectingMed.id,
                approved: false,
                reason: rejectionReason,
              });
            }}
            className="space-y-4"
          >
            <Textarea
              label="Rejection reason"
              required
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Incorrect active composition strength or missing pack size details"
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRejectingMed(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="danger" loading={reviewMutation.isPending}>
                Confirm Rejection
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
