'use client';

import { useState } from 'react';
import { DynamicIcon, iconNames } from 'lucide-react/dynamic';
import { Pencil, Trash2, Wallet } from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { DeleteConfirmationDialog } from '@/shared/components/ui/delete-confirmation-dialog';
import { EmptyListState } from '@/shared/components/ui/empty-list-state';
import { IconColorBadge } from '@/shared/components/ui/icon-color-badge';
import { PaginationControls } from '@/shared/components/ui/pagination-controls';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table';
import { TableCard } from '@/shared/components/ui/table-card';
import { cn } from '@/shared/lib/class-name.util';
import type { AccountDTO } from '../data/account-api.client';
import { ACCOUNT_TYPE_LABELS, type AccountTypeValue } from '../data/account.schema';

type AccountListComponentProps = {
  accounts: AccountDTO[];
  isLoading?: boolean;
  removingId?: string | null;
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onEdit: (account: AccountDTO) => void;
  onConfirmDelete: (account: AccountDTO) => void;
};

/**
 * `icon` é uma string livre salva pelo backend (sem VO/validação de formato —
 * decisão do `design.md`), então buscamos o nome na lista de ícones
 * conhecidos do `lucide-react/dynamic` antes de renderizar (mesma técnica de
 * `icon-combobox.tsx`), com fallback para um ícone genérico quando vazio ou
 * desconhecido.
 */
function resolveIconName(icon?: string) {
  if (!icon) {
    return null;
  }
  return iconNames.find((name) => name === icon) ?? null;
}

function AccountIcon({ icon }: { icon?: string }) {
  const resolvedIcon = resolveIconName(icon);

  if (resolvedIcon) {
    return <DynamicIcon name={resolvedIcon} className="size-4" />;
  }

  // Sem cor de fundo própria aqui: herda a cor calculada pelo `IconColorBadge`
  // que o envolve (ou a cor neutra do tema, quando a conta não tem `color`).
  return <Wallet className="size-4" />;
}

/**
 * Lista das contas do usuário autenticado (`GET /accounts`, inclui ativas e
 * inativas). Ativar/desativar uma conta é feito pelo formulário de edição
 * (campo "Conta ativa"). A exclusão aqui é permanente (hard delete) — por
 * isso está disponível para contas ativas e inativas, e nunca chama a API
 * diretamente: abre o `DeleteConfirmationDialog` e só confirma após a
 * palavra digitada.
 */
export function AccountListComponent({
  accounts,
  isLoading = false,
  removingId,
  page,
  totalPages,
  totalItems,
  onPageChange,
  onEdit,
  onConfirmDelete,
}: AccountListComponentProps) {
  const [pendingDeletion, setPendingDeletion] = useState<AccountDTO | null>(null);

  function handleRequestDelete(account: AccountDTO) {
    setPendingDeletion(account);
  }

  function handleConfirm() {
    if (!pendingDeletion) {
      return;
    }
    onConfirmDelete(pendingDeletion);
    setPendingDeletion(null);
  }

  if (!isLoading && accounts.length === 0 && totalItems === 0) {
    return (
      <EmptyListState
        title="Nenhuma conta cadastrada"
        subtitle="Crie sua primeira conta para começar a organizar suas finanças."
      />
    );
  }

  return (
    <>
      <TableCard
        title="Contas"
        subtitle="Contas financeiras cadastradas para organizar categorias e lançamentos."
        footer={
          <PaginationControls
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            totalLabel="contas"
            onPageChange={onPageChange}
            disabled={isLoading}
          />
        }
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Instituição</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {accounts.map((account) => {
              const isInactive = !account.isActive;

              return (
                <TableRow key={account.id} className={cn(isInactive && 'opacity-60')}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <IconColorBadge color={account.color} icon={<AccountIcon icon={account.icon} />} />
                      <span className="font-medium">{account.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>{ACCOUNT_TYPE_LABELS[account.type as AccountTypeValue] ?? account.type}</TableCell>
                  <TableCell>{account.financialInstitution || '—'}</TableCell>
                  <TableCell>
                    {isInactive ? (
                      <Badge variant="outline" className="border-destructive/40 text-destructive">
                        Inativa
                      </Badge>
                    ) : (
                      <Badge variant="secondary">Ativa</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => onEdit(account)}>
                        <Pencil className="size-4" />
                        Editar
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={removingId === account.id}
                        onClick={() => handleRequestDelete(account)}
                      >
                        <Trash2 className="size-4" />
                        Excluir
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableCard>

      <DeleteConfirmationDialog
        open={pendingDeletion !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPendingDeletion(null);
          }
        }}
        onConfirm={handleConfirm}
        title="Excluir conta"
        description='Esta ação remove a conta permanentemente e não pode ser desfeita. Para apenas ocultá-la sem perder o histórico, use a opção "Conta ativa" no formulário de edição.'
        itemLabel="Conta"
        itemValue={pendingDeletion?.name}
        confirmWord="excluir"
        confirmLabel="Excluir"
        isConfirming={pendingDeletion ? removingId === pendingDeletion.id : false}
      />
    </>
  );
}
