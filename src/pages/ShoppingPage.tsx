import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  CheckCheck,
  Copy,
  Download,
  Eraser,
  ListChecks,
  Merge,
  Pencil,
  Plus,
  Printer,
  Share2,
  ShoppingBasket,
  Trash2,
} from 'lucide-react';
import type { ShoppingCategoryId, ShoppingItem } from '@/types';
import { useShoppingLists } from '@/hooks/useLibrary';
import { useUiStore } from '@/store/uiStore';
import { useDocumentTitle } from '@/hooks/useEnvironment';
import { SHOPPING_CATEGORIES, categorizeIngredient, mergeShoppingItems } from '@/utils/ingredients';
import { UNITS } from '@/utils/units';
import {
  addItemsToShoppingList,
  clearCheckedShoppingItems,
  createShoppingList,
  deleteShoppingList,
  removeShoppingItem,
  renameShoppingList,
  replaceShoppingItems,
  setShoppingItemChecked,
  updateShoppingItem,
} from '@/services/repository';
import { confirmDialog, toastError, toastSuccess, toastWarning } from '@/store/feedbackStore';
import { copyText, cn, downloadBlob, uid } from '@/utils/helpers';
import { formatAmountWithUnit } from '@/utils/arabic';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field, NumberInput, Select, TextInput } from '@/components/ui/Form';
import { EmptyState } from '@/components/ui/Feedback';
import { ProgressBar } from '@/components/ui/Stepper';
import { Badge } from '@/components/ui/Badge';
import { parseNumericInput } from '@/utils/arabic';

const UNIT_OPTIONS = Object.values(UNITS)
  .filter((unit) => unit.key !== 'taste')
  .map((unit) => unit.label);

interface ItemDraft {
  name: string;
  amount: string;
  unit: string;
  category: ShoppingCategoryId;
  note: string;
}

const BLANK_ITEM: ItemDraft = { name: '', amount: '', unit: '', category: 'other', note: '' };

function itemToDraft(item: ShoppingItem): ItemDraft {
  return {
    name: item.name,
    amount: item.amount !== undefined ? String(item.amount) : '',
    unit: item.unit ?? '',
    category: item.category,
    note: item.note ?? '',
  };
}

function draftToItem(draft: ItemDraft, id: string, sourceRecipeId?: string): ShoppingItem {
  const amount = draft.amount.trim() ? parseNumericInput(draft.amount) : null;
  return {
    id,
    name: draft.name.trim(),
    amount: amount ?? undefined,
    unit: draft.unit || undefined,
    category: draft.category,
    checked: false,
    note: draft.note.trim() || undefined,
    sourceRecipeId,
  };
}

export function ShoppingPage() {
  useDocumentTitle('قائمة التسوق');
  const lists = useShoppingLists();
  const activeListId = useUiStore((state) => state.activeShoppingListId);
  const setActiveListId = useUiStore((state) => state.setActiveShoppingListId);

  const [createOpen, setCreateOpen] = useState(false);
  const [newListName, setNewListName] = useState('قائمة السوق');
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [itemOpen, setItemOpen] = useState(false);
  const [itemDraft, setItemDraft] = useState<ItemDraft>(BLANK_ITEM);
  const [itemAmountError, setItemAmountError] = useState('');
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null);
  const [filter, setFilter] = useState('');
  const [hideChecked, setHideChecked] = useState(false);
  const [busy, setBusy] = useState(false);

  const activeList = useMemo(
    () => (lists ?? []).find((list) => list.id === activeListId) ?? (lists ?? [])[0],
    [lists, activeListId],
  );

  useEffect(() => {
    if (!lists) return;
    if (!lists.length) {
      if (activeListId) setActiveListId(null);
      return;
    }
    if (!activeListId || !lists.some((list) => list.id === activeListId)) {
      setActiveListId(lists[0].id);
    }
  }, [lists, activeListId, setActiveListId]);

  const items = activeList?.items ?? [];
  const checkedCount = items.filter((item) => item.checked).length;
  const progress = items.length ? Math.round((checkedCount / items.length) * 100) : 0;

  const filteredItems = useMemo(() => {
    const query = filter.trim();
    return items.filter((item) => {
      if (hideChecked && item.checked) return false;
      if (!query) return true;
      return item.name.includes(query) || (item.note ?? '').includes(query);
    });
  }, [items, filter, hideChecked]);

  const grouped = useMemo(
    () =>
      SHOPPING_CATEGORIES.map((category) => ({
        ...category,
        items: filteredItems.filter((item) => item.category === category.id),
      })).filter((group) => group.items.length > 0),
    [filteredItems],
  );

  const ensureActive = () => {
    if (!activeList) {
      toastWarning('اختاري قائمة أولاً', 'أنشئي قائمة تسوق جديدة للبدء.');
      return false;
    }
    return true;
  };

  const createList = async () => {
    setBusy(true);
    try {
      const id = await createShoppingList(newListName.trim() || 'قائمة السوق');
      setActiveListId(id);
      setCreateOpen(false);
      setNewListName('قائمة السوق');
      toastSuccess('تمام يا أحلى أخت، جهّزنا قائمتك', 'ابدئي بإضافة المقادير، أو أضيفيها مباشرة من أي وصفة.');
    } catch {
      toastError('تعذّر إنشاء القائمة');
    } finally {
      setBusy(false);
    }
  };

  const removeList = async () => {
    if (!activeList) return;
    const ok = await confirmDialog({
      title: 'حذف القائمة؟',
      description: `بنحذف «${activeList.name}» وكل عناصرها من هذا الجهاز. ما ينفع التراجع.`,
      confirmLabel: 'احذف القائمة',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await deleteShoppingList(activeList.id);
      toastSuccess('انحذفت القائمة');
    } catch {
      toastError('تعذّر حذف القائمة');
    }
  };

  const saveRename = async () => {
    if (!activeList) return;
    setBusy(true);
    try {
      await renameShoppingList(activeList.id, renameValue);
      setRenameOpen(false);
      toastSuccess('تمام، حفظنا الاسم الجديد');
    } catch {
      toastError('تعذّر تحديث الاسم');
    } finally {
      setBusy(false);
    }
  };

  const openAddItem = () => {
    setEditingItem(null);
    setItemDraft(BLANK_ITEM);
    setItemAmountError('');
    setItemOpen(true);
  };

  const openEditItem = (item: ShoppingItem) => {
    setEditingItem(item);
    setItemDraft(itemToDraft(item));
    setItemAmountError('');
    setItemOpen(true);
  };

  const saveItem = async () => {
    if (!ensureActive() || !activeList) return;
    if (!itemDraft.name.trim()) {
      toastError('اكتب اسم المكوّن');
      return;
    }
    const amount = itemDraft.amount.trim() ? parseNumericInput(itemDraft.amount) : null;
    if (itemDraft.amount.trim() && (amount === null || amount < 0)) {
      setItemAmountError('الكمية غير صحيحة. اكتب رقماً مثل ٢ أو 2.5، أو اتركها فارغة.');
      return;
    }
    setItemAmountError('');
    setBusy(true);
    try {
      if (editingItem) {
        const updated = draftToItem(itemDraft, editingItem.id, editingItem.sourceRecipeId);
        await updateShoppingItem(activeList.id, { ...updated, checked: editingItem.checked });
        toastSuccess('تمام، حفظنا التعديل');
      } else {
        await addItemsToShoppingList(activeList.id, [
          draftToItem(itemDraft, uid('shop'), undefined),
        ]);
        toastSuccess('انضاف للقائمة، صار جاهز للسوق');
      }
      setItemOpen(false);
      setItemDraft(BLANK_ITEM);
      setEditingItem(null);
    } catch {
      toastError('تعذّر حفظ المكوّن');
    } finally {
      setBusy(false);
    }
  };

  const toggleItem = async (item: ShoppingItem) => {
    if (!activeList) return;
    try {
      await setShoppingItemChecked(activeList.id, item.id, !item.checked);
    } catch {
      toastError('تعذّر تحديث العنصر');
    }
  };

  const removeItem = async (item: ShoppingItem) => {
    if (!activeList) return;
    try {
      await removeShoppingItem(activeList.id, item.id);
      toastSuccess('انحذف المكوّن', item.name);
    } catch {
      toastError('تعذّر حذف المكوّن');
    }
  };

  const toggleAll = async () => {
    if (!activeList) return;
    const shouldCheck = checkedCount < items.length;
    try {
      await replaceShoppingItems(
        activeList.id,
        items.map((item) => ({ ...item, checked: shouldCheck })),
      );
    } catch {
      toastError('تعذّر تحديث القائمة');
    }
  };

  const clearChecked = async () => {
    if (!activeList || !checkedCount) return;
    const ok = await confirmDialog({
      title: 'مسح المشترى؟',
      description: `بنحذف ${checkedCount} عنصر محدد من القائمة.`,
      confirmLabel: 'امسح المحدد',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await clearCheckedShoppingItems(activeList.id);
      toastSuccess('مسحنا العناصر المشتراة');
    } catch {
      toastError('تعذّر مسح العناصر');
    }
  };

  const mergeDuplicates = async () => {
    if (!activeList) return;
    const before = items.length;
    const merged = mergeShoppingItems(
      items.map((item) => ({
        name: item.name,
        amount: item.amount,
        unit: item.unit,
        category: item.category,
        note: item.note,
        sourceRecipeId: item.sourceRecipeId,
      })),
    );
    if (merged.length === before) {
      toastSuccess('ما فيه تكرار', 'كل المكوّنات متميزة بالفعل.');
      return;
    }
    const nextItems: ShoppingItem[] = merged.map((item, index) => ({
      id: items[index]?.id ?? uid('shop'),
      name: item.name,
      amount: item.amount,
      unit: item.unit,
      category: item.category ?? 'other',
      checked: false,
      note: item.note,
      sourceRecipeId: item.sourceRecipeId,
    }));
    try {
      await replaceShoppingItems(activeList.id, nextItems);
      toastSuccess('دمجنا المكوّنات المتشابهة', `${before} عنصر صار ${nextItems.length}.`);
    } catch {
      toastError('تعذّر دمج المكوّنات');
    }
  };

  const listAsText = () => {
    if (!activeList) return '';
    const lines = [`🛒 ${activeList.name}`, ''];
    for (const group of SHOPPING_CATEGORIES) {
      const groupItems = activeList.items.filter((item) => item.category === group.id);
      if (!groupItems.length) continue;
      lines.push(`${group.emoji} ${group.label}`);
      for (const item of groupItems) {
        lines.push(`${item.checked ? '☑' : '☐'} ${formatAmountWithUnit(item.amount, item.unit)} — ${item.name}`);
      }
      lines.push('');
    }
    lines.push('— من فزعة أخوك');
    return lines.join('\n');
  };

  const copyList = async () => {
    try {
      await copyText(listAsText());
      toastSuccess('نسخنا القائمة', 'تقدر تلصقها في واتساب أو الملاحظات.');
    } catch {
      toastError('تعذّر نسخ القائمة');
    }
  };

  const shareList = async () => {
    const text = listAsText();
    try {
      if (navigator.share) {
        await navigator.share({ title: activeList?.name ?? 'قائمة التسوق', text });
      } else {
        await copyText(text);
        toastSuccess('نسخنا القائمة', 'المشاركة غير مدعومة هنا، فنسخناها لك.');
      }
    } catch {
      // The user may have cancelled the share sheet.
    }
  };

  const downloadList = () => {
    if (!activeList) return;
    downloadBlob(new Blob([listAsText()], { type: 'text/plain;charset=utf-8' }), `${activeList.name}.txt`);
    toastSuccess('نزّلنا القائمة');
  };

  return (
    <div className="page-container">
      <section className="no-print relative overflow-hidden rounded-[2rem] border border-line bg-[linear-gradient(135deg,#DCEDE4,#FFF8EF_55%,#F6E4D4)] p-5 sm:p-7 dark:bg-[linear-gradient(135deg,#243630,#191714_55%,#33261d)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge tone="sage" className="gap-1.5">
              <ShoppingBasket className="h-3.5 w-3.5" /> قائمة التسوق
            </Badge>
            <h1 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">كل اللي تحتاجه للسوق في قائمة</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
              نجهّز قائمتك من الوصفات أو يدوياً، ونرتّبها حسب أقسام السوق، ونعلّم اللي انشرى. كل شي محفوظ على جهازك.
            </p>
          </div>
          <Button onClick={() => setCreateOpen(true)} icon={<Plus className="h-4 w-4" />} className="shrink-0">
            قائمة جديدة
          </Button>
        </div>
      </section>

      {(lists ?? []).length > 0 && (
        <div className="no-print no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
          {(lists ?? []).map((list) => {
            const active = list.id === activeList?.id;
            const listChecked = list.items.filter((item) => item.checked).length;
            return (
              <button
                key={list.id}
                type="button"
                onClick={() => setActiveListId(list.id)}
                className={cn(
                  'flex shrink-0 items-center gap-2 rounded-2xl border px-3.5 py-2.5 text-sm font-bold transition',
                  active
                    ? 'border-brand bg-brand text-[#fff8ef] dark:border-brand dark:bg-brand dark:text-[#221a13]'
                    : 'border-line bg-surface text-ink hover:border-caramel',
                )}
              >
                <ListChecks className="h-4 w-4" />
                <span className="max-w-[11rem] truncate">{list.name}</span>
                <span className={cn('text-[0.68rem]', active ? 'opacity-80' : 'text-muted')}>
                  {listChecked}/{list.items.length}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {!activeList ? (
        <div className="no-print mt-6">
          <EmptyState
            icon={<ShoppingBasket className="h-7 w-7" />}
            title="ما فيه قائمة تسوق بعد"
            description="أنشئي قائمتك الأولى، وبعدها أضيفي المقادير من أي وصفة بضغطة، أو اكتبيها بنفسك."
            action={
              <Button onClick={() => setCreateOpen(true)} icon={<Plus className="h-4 w-4" />}>
                أنشئ أول قائمة
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <section className="no-print mt-5 surface-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-2xl font-bold">{activeList.name}</h2>
                  <Badge tone={progress === 100 && items.length ? 'success' : 'neutral'}>
                    {items.length ? `${progress}٪ مكتمل` : 'فاضية'}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-muted">
                  {items.length} عنصر · {checkedCount} تم شراؤه · {items.length - checkedCount} باقي
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setRenameValue(activeList.name);
                    setRenameOpen(true);
                  }}
                  icon={<Pencil className="h-3.5 w-3.5" />}
                >
                  تعديل الاسم
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={removeList}
                  icon={<Trash2 className="h-3.5 w-3.5" />}
                  className="text-danger"
                >
                  حذف
                </Button>
              </div>
            </div>

            {items.length > 0 && <ProgressBar value={progress} tone="sage" className="mt-4" label="نسبة شراء القائمة" />}

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              <Button size="sm" onClick={openAddItem} icon={<Plus className="h-4 w-4" />}>
                أضف مكوّن
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={toggleAll}
                disabled={!items.length}
                icon={<CheckCheck className="h-4 w-4" />}
              >
                {checkedCount === items.length && items.length ? 'إلغاء الكل' : 'تحديد الكل'}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={clearChecked}
                disabled={!checkedCount}
                icon={<Eraser className="h-4 w-4" />}
              >
                مسح المشترى
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={mergeDuplicates}
                disabled={items.length < 2}
                icon={<Merge className="h-4 w-4" />}
              >
                دمج المتكرر
              </Button>
              <Button size="sm" variant="secondary" onClick={() => void copyList()} icon={<Copy className="h-4 w-4" />}>
                نسخ
              </Button>
              <Button size="sm" variant="secondary" onClick={() => void shareList()} icon={<Share2 className="h-4 w-4" />}>
                مشاركة
              </Button>
            </div>

            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              <Button size="sm" variant="ghost" onClick={downloadList} icon={<Download className="h-4 w-4" />}>
                تنزيل
              </Button>
              <Button size="sm" variant="ghost" onClick={() => window.print()} icon={<Printer className="h-4 w-4" />}>
                طباعة
              </Button>
              <Link
                to="/recipes"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-brand transition hover:bg-peach/50 dark:hover:bg-elevated"
              >
                أضف من الوصفات
              </Link>
            </div>
          </section>

          <div className="no-print mt-4 flex flex-wrap items-center gap-2">
            <TextInput
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="دوّر في القائمة…"
              className="h-10 min-h-10 w-full py-1 text-sm sm:w-56"
              aria-label="فلترة عناصر القائمة"
            />
            <button type="button" onClick={() => setHideChecked((value) => !value)} className="chip min-h-10" data-active={hideChecked}>
              <Check className="h-4 w-4" /> إخفاء المشترى
            </button>
            {filter && (
              <button type="button" onClick={() => setFilter('')} className="text-xs font-bold text-brand">
                مسح الفلتر
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="no-print mt-5">
              <EmptyState
                icon={<ShoppingBasket className="h-7 w-7" />}
                title="القائمة فاضية"
                description="أضف مكوّناً يدوياً، أو افتح أي وصفة واضغط «أضف للسلة» عشان ننقل المقادير لك."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button onClick={openAddItem} icon={<Plus className="h-4 w-4" />}>
                      أضف مكوّن
                    </Button>
                    <Link
                      to="/recipes"
                      className="inline-flex h-11 items-center rounded-2xl border border-line bg-surface px-5 text-sm font-semibold transition hover:border-caramel"
                    >
                      تصفّح الوصفات
                    </Link>
                  </div>
                }
              />
            </div>
          ) : grouped.length === 0 ? (
            <div className="no-print mt-5 rounded-2xl border border-dashed border-line px-5 py-10 text-center">
              <p className="font-bold">ما لقينا عنصر مطابق</p>
              <p className="mt-1 text-sm text-muted">جرّب كلمة ثانية أو أطفئ «إخفاء المشترى».</p>
            </div>
          ) : (
            <div className="no-print mt-4 space-y-4">
              {grouped.map((group) => (
                <section key={group.id} className="surface-card overflow-hidden">
                  <header className="flex items-center justify-between border-b border-line/70 bg-elevated/40 px-4 py-2.5">
                    <h3 className="flex items-center gap-2 text-sm font-bold">
                      <span aria-hidden>{group.emoji}</span> {group.label}
                    </h3>
                    <span className="text-xs text-muted">
                      {group.items.filter((item) => item.checked).length}/{group.items.length}
                    </span>
                  </header>
                  <ul className="divide-y divide-line/60">
                    {group.items.map((item) => (
                      <li key={item.id} className="flex items-center gap-2 px-3 py-2.5 sm:px-4">
                        <button
                          type="button"
                          onClick={() => void toggleItem(item)}
                          className={cn(
                            'grid h-6 w-6 shrink-0 place-items-center rounded-lg border transition',
                            item.checked
                              ? 'border-brand bg-brand text-[#fff8ef] dark:text-[#221a13]'
                              : 'border-line bg-surface hover:border-caramel',
                          )}
                          aria-label={item.checked ? `إلغاء تحديد ${item.name}` : `تحديد ${item.name}`}
                          aria-pressed={item.checked}
                        >
                          {item.checked && <Check className="h-4 w-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditItem(item)}
                          className="min-w-0 flex-1 text-start"
                          aria-label={`تعديل ${item.name}`}
                        >
                          <span className={cn('block truncate text-sm font-medium', item.checked && 'text-muted line-through')}>
                            <span className="font-bold">{formatAmountWithUnit(item.amount, item.unit)}</span> — {item.name}
                          </span>
                          {item.note && <span className="block truncate text-[0.7rem] text-muted">{item.note}</span>}
                        </button>
                        <button
                          type="button"
                          onClick={() => void removeItem(item)}
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-[#F5DBD6] hover:text-danger dark:hover:bg-[#3D2825]"
                          aria-label={`حذف ${item.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}

          <p className="no-print mt-4 text-center text-[0.7rem] text-muted">
            القائمة تنحفظ تلقائياً على جهازك. الدمج يحافظ على المقادير المتوافقة فقط، وما يخلط بين الكوب والجرام.
          </p>

          {/* Print-only version */}
          <div className="print-only mt-6">
            <h1 className="text-2xl font-bold">🛒 {activeList.name}</h1>
            <p className="mt-1 text-sm">من فزعة أخوك — {items.length} عنصر</p>
            <div className="mt-4 space-y-4">
              {SHOPPING_CATEGORIES.map((group) => {
                const groupItems = activeList.items.filter((item) => item.category === group.id);
                if (!groupItems.length) return null;
                return (
                  <div key={group.id} className="print-avoid-break">
                    <h2 className="border-b border-black/20 pb-1 text-base font-bold">{group.label}</h2>
                    <ul className="mt-1 space-y-0.5 text-sm">
                      {groupItems.map((item) => (
                        <li key={item.id}>
                          ☐ {formatAmountWithUnit(item.amount, item.unit)} — {item.name}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Create list dialog */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="قائمة تسوق جديدة"
        description="سمّيها باسم يسهّل عليك، مثل «سوق الأسبوع» أو «أغراض العزيمة»."
        footer={
          <div className="flex gap-2">
            <Button onClick={createList} loading={busy} icon={<Plus className="h-4 w-4" />}>
              أنشئ القائمة
            </Button>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              إلغاء
            </Button>
          </div>
        }
      >
        <Field label="اسم القائمة" htmlFor="new-list-name">
          <TextInput
            id="new-list-name"
            value={newListName}
            onChange={(event) => setNewListName(event.target.value)}
            placeholder="قائمة السوق"
            maxLength={80}
            data-autofocus
          />
        </Field>
      </Dialog>

      {/* Rename list dialog */}
      <Dialog
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
        title="تعديل اسم القائمة"
        footer={
          <div className="flex gap-2">
            <Button onClick={saveRename} loading={busy}>
              احفظ الاسم
            </Button>
            <Button variant="secondary" onClick={() => setRenameOpen(false)}>
              إلغاء
            </Button>
          </div>
        }
      >
        <Field label="اسم القائمة" htmlFor="rename-list">
          <TextInput
            id="rename-list"
            value={renameValue}
            onChange={(event) => setRenameValue(event.target.value)}
            maxLength={80}
            data-autofocus
          />
        </Field>
      </Dialog>

      {/* Add / edit item dialog */}
      <Dialog
        open={itemOpen}
        onClose={() => setItemOpen(false)}
        title={editingItem ? 'تعديل المكوّن' : 'إضافة مكوّن'}
        description="الكمية والوحدة اختيارية، لكنها تسهّل عليك في السوق."
        footer={
          <div className="flex gap-2">
            <Button onClick={saveItem} loading={busy} icon={<Check className="h-4 w-4" />}>
              {editingItem ? 'احفظ التعديل' : 'أضف للقائمة'}
            </Button>
            <Button variant="secondary" onClick={() => setItemOpen(false)}>
              إلغاء
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Field label="اسم المكوّن" htmlFor="item-name" required>
            <TextInput
              id="item-name"
              value={itemDraft.name}
              onChange={(event) => setItemDraft((draft) => ({ ...draft, name: event.target.value }))}
              placeholder="مثلاً: طماطم"
              maxLength={120}
              data-autofocus
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="الكمية" htmlFor="item-amount" error={itemAmountError}>
              <NumberInput
                id="item-amount"
                value={itemDraft.amount}
                onValueChange={(amount) => {
                  setItemDraft((draft) => ({ ...draft, amount }));
                  if (itemAmountError) setItemAmountError('');
                }}
                invalid={Boolean(itemAmountError)}
                placeholder="2"
                inputMode="decimal"
              />
            </Field>
            <Field label="الوحدة" htmlFor="item-unit">
              <Select
                id="item-unit"
                value={itemDraft.unit}
                onChange={(event) => setItemDraft((draft) => ({ ...draft, unit: event.target.value }))}
              >
                <option value="">بدون وحدة</option>
                {UNIT_OPTIONS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="القسم في السوق" htmlFor="item-category">
            <Select
              id="item-category"
              value={itemDraft.category}
              onChange={(event) =>
                setItemDraft((draft) => ({ ...draft, category: event.target.value as ShoppingCategoryId }))
              }
              onBlur={() => {
                if (!editingItem && itemDraft.name) {
                  setItemDraft((draft) => ({ ...draft, category: categorizeIngredient(draft.name) }));
                }
              }}
            >
              {SHOPPING_CATEGORIES.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.emoji} {category.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="ملاحظة" htmlFor="item-note" hint="مثلاً: النوع اللي تحبه، أو من أي وصفة.">
            <TextInput
              id="item-note"
              value={itemDraft.note}
              onChange={(event) => setItemDraft((draft) => ({ ...draft, note: event.target.value }))}
              placeholder="اختياري"
              maxLength={160}
            />
          </Field>
        </div>
      </Dialog>
    </div>
  );
}
