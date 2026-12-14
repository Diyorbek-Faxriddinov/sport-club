import type { Client, Role, User, UserInput, UserUpdateInput } from '@sportklub/shared';
import { ROLE_LABELS, ROLES, userInputSchema, userUpdateSchema } from '@sportklub/shared';
import { KeyRound, Pencil, Phone, Plus, ShieldCheck, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { z } from 'zod';
import { useSaveUser, useUsers } from '@/api/hooks';
import { ClientPicker } from '@/components/shared/ClientPicker';
import { PageHeader } from '@/components/shared/PageHeader';
import { RoleBadge } from '@/components/shared/StatusBadges';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Switch } from '@/components/ui/Controls';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Field, SelectField, TextField } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { Segmented } from '@/components/ui/Segmented';
import { useZodForm } from '@/hooks/useZodForm';
import { formatTimeAgo } from '@/lib/format';
import { handleFormError } from '@/lib/notify';
import { useCurrentUser } from '@/store/auth';

export default function StaffPage() {
  const me = useCurrentUser();
  const users = useUsers();
  const [role, setRole] = useState<Role | 'all'>('all');
  const [modal, setModal] = useState<{ user?: User } | null>(null);
  const rows = users.data?.filter((u) => role === 'all' || u.role === role);
  const count = (r: Role) => users.data?.filter((u) => u.role === r).length ?? 0;

  const columns: Column<User>[] = [
    {
      key: 'user',
      header: 'Foydalanuvchi',
      cell: (u) => (
        <div className="flex items-center gap-3">
          <Avatar name={u.fullName} />
          <div>
            <div className="flex items-center gap-2 font-bold">
              {u.fullName}
              {u.id === me.id && <Badge tone="brand">Siz</Badge>}
            </div>
            <div className="text-xs text-subtle">@{u.username}</div>
          </div>
        </div>
      ),
    },
    { key: 'role', header: 'Rol', cell: (u) => <RoleBadge role={u.role} /> },
    { key: 'phone', header: 'Telefon', cell: (u) => <span className="text-[13px] text-muted tabular-nums">{u.phone ?? '—'}</span> },
    { key: 'last', header: 'Oxirgi kirish', cell: (u) => <span className="text-[13px] text-muted">{u.lastLoginAt ? formatTimeAgo(u.lastLoginAt) : 'Hali kirmagan'}</span> },
    {
      key: 'status',
      header: 'Holat',
      cell: (u) => (
        <Badge tone={u.isActive ? 'success' : 'neutral'} dot>
          {u.isActive ? 'Faol' : "O'chirilgan"}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      cell: (u) => (
        <Button size="icon-sm" variant="ghost" aria-label="Tahrirlash" onClick={() => setModal({ user: u })}>
          <Pencil className="size-4" />
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Xodimlar va akkauntlar"
        description="Tizim foydalanuvchilari, rollar va kirish huquqlari."
        actions={
          <Button icon={Plus} onClick={() => setModal({})}>
            Akkaunt yaratish
          </Button>
        }
      />
      <Card>
        <div className="border-b border-line p-4">
          <Segmented
            value={role}
            onChange={setRole}
            options={[{ value: 'all' as const, label: 'Barchasi', count: users.data?.length }, ...ROLES.map((r) => ({ value: r, label: ROLE_LABELS[r], count: count(r) }))]}
          />
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          loading={users.isFetching}
          rowKey={(u) => u.id}
          mobileCard={(u) => (
            <div className="flex items-center gap-3" onClick={() => setModal({ user: u })}>
              <Avatar name={u.fullName} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold">{u.fullName}</div>
                <div className="text-xs text-subtle">@{u.username}</div>
              </div>
              <RoleBadge role={u.role} />
            </div>
          )}
        />
      </Card>
      <UserFormModal open={!!modal} onClose={() => setModal(null)} user={modal?.user} />
    </>
  );
}

function UserFormModal({ open, onClose, user }: { open: boolean; onClose: () => void; user?: User }) {
  const me = useCurrentUser();
  const save = useSaveUser();
  const [client, setClient] = useState<Pick<Client, 'id' | 'fullName'> | null>(null);
  const isSelf = user?.id === me.id;

  const initial = () => ({
    username: user?.username ?? '',
    fullName: user?.fullName ?? '',
    role: (user?.role ?? 'coach') as Role,
    phone: user?.phone ?? '',
    clientId: user?.clientId ? String(user.clientId) : '',
    password: '',
    isActive: user?.isActive ?? true,
  });
  const schema = (user ? userUpdateSchema : userInputSchema) as z.ZodType<UserInput | UserUpdateInput>;
  const form = useZodForm(schema, initial());
  const { reset } = form;

  useEffect(() => {
    if (!open) return;
    reset(initial());
    setClient(user?.clientId ? { id: user.clientId, fullName: user.fullName } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user, reset]);

  const submit = form.submit((input) => {
    const opts = { onSuccess: onClose, onError: (e: unknown) => handleFormError(e, form.setServerErrors) };
    if (user) save.mutate({ id: user.id, input: input as UserUpdateInput }, opts);
    else save.mutate({ input: input as UserInput }, opts);
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={user ? 'Akkauntni tahrirlash' : 'Yangi akkaunt'}
      description={user ? `@${user.username}` : 'Xodim yoki mijoz uchun tizimga kirish akkaunti'}
      icon={<div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-500/12 text-brand-500">{user ? <ShieldCheck className="size-5" /> : <UserPlus className="size-5" />}</div>}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button type="submit" form="user-form" loading={save.isPending}>
            Saqlash
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <TextField label="Ism familiya" required className="sm:col-span-2" {...form.field('fullName')} error={form.errors.fullName} />
        {!user && <TextField label="Login" required placeholder="masalan, jasur" autoComplete="off" {...form.field('username')} error={form.errors.username} />}
        <SelectField label="Rol" required disabled={isSelf} {...form.field('role')} error={form.errors.role} hint={isSelf ? "O'z rolingizni o'zgartira olmaysiz" : undefined}>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </SelectField>
        <TextField label="Telefon" icon={Phone} placeholder="+998 90 123 45 67" className={user ? '' : 'sm:col-span-2'} {...form.field('phone')} error={form.errors.phone} />
        {form.values.role === 'client' && (
          <Field label="Bog'langan mijoz" required error={form.errors.clientId} className="sm:col-span-2">
            <ClientPicker
              value={client}
              invalid={!!form.errors.clientId}
              onChange={(c) => {
                setClient(c);
                form.set('clientId', c ? String(c.id) : '');
              }}
            />
          </Field>
        )}
        <TextField
          label={user ? 'Yangi parol' : 'Parol'}
          required={!user}
          type="password"
          icon={KeyRound}
          autoComplete="new-password"
          placeholder={user ? "O'zgartirmaslik uchun bo'sh qoldiring" : '8–72 belgi, harf va raqam'}
          className="sm:col-span-2"
          {...form.field('password')}
          error={form.errors.password}
        />
        {user && (
          <div className="rounded-2xl border border-line p-4 sm:col-span-2">
            <Switch checked={form.values.isActive} onChange={(v) => form.set('isActive', v)} disabled={isSelf} label="Akkaunt faol" description="O'chirilgan akkaunt tizimga kira olmaydi" />
          </div>
        )}
      </form>
    </Modal>
  );
}
