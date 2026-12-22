'use client';

import { useState } from 'react';
import { DynamicIcon, iconNames } from 'lucide-react/dynamic';
import { CreditCard as CreditCardIconGlyph, Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { DeleteConfirmationDialog } from '@/shared/components/ui/delete-confirmation-dialog';
import { EmptyListState } from '@/shared/components/ui/empty-list-state';
import { IconColorBadge } from '@/shared/components/ui/icon-color-badge';
import { PaginationControls } from '@/shared/components/ui/pagination-controls';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/components/ui/table';
import { TableCard } from '@/shared/components/ui/table-card';
import { cn } from '@/shared/lib/class-name.util';
import type { CreditCardDTO } from '../data/credit-card-api.client';
import { CREDIT_CARD_BRAND_LABELS, type CreditCardBrandValue } from '../data/credit-card.schema';

type CreditCardListComponentProps = {
  creditCards: CreditCardDTO[];
  isLoading?: boolean;
  removingId?: string | null;
  page: number;
  totalPages: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onEdit: (creditCard: CreditCardDTO) => void;
  onConfirmDelete: (creditCard: CreditCardDTO) => void;
};

/**
 * `icon` é uma string livre salva pelo backend (sem VO/validação de formato),
 * então buscamos o nome na lista de ícones conhecidos do `lucide-react/dynamic`
 * antes de renderizar (mesma técnica de `account-list.component.tsx`), com
 * fallback para um ícone genérico de cartão quando vazio ou desconhecido.
 */
function resolveIconName(icon?: string) {
  if (!icon) {
    return null;
  }
  return iconNames.find((name) => name === icon) ?? null;
}

function CreditCardIcon({ icon }: { icon?: string }) {
  const resolvedIcon = resolveIconName(icon);

  if (resolvedIcon) {
    return <DynamicIcon name={resolvedIcon} className="size-4" />;
  }

  return <CreditCardIconGlyph className="size-4" />;
}

/** Formata `limit` (centavos, inteiro) como moeda BRL para exibição na listagem. */
function formatLimit(limitInCents?: number): string {
  if (typeof limitInCents !== 'number') {
    return '—';
  }
  return (limitInCents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/**
 * Lista dos cartões do usuário autenticado (`GET /credit-cards`, PAGINADA,
 * inclui ativos e inativos). Ativar/desativar um cartão é feito pelo
 * formulário de edição (campo "Cartão ativo"). A exclusão aqui é permanente
 * (hard delete) — por isso está disponível para cartões ativos e inativos, e
 * nunca chama a API diretamente: abre o `DeleteConfirmationDialog` e só
 * confirma após a palavra digitada. A paginação (`PaginationControls`) fica
 * no rodapé do card, ligada ao `goToPage` do hook de listagem.
 */
export function CreditCardListComponent({
  creditCards,
  isLoading = false,
  removingId,
  page,
  totalPages,
  totalItems,
  onPageChange,
  onEdit,
  onConfirmDelete,
}: CreditCardListComponentProps) {
  const [pendingDeletion, setPendingDeletion] = useState<CreditCardDTO | null>(null);

  function handleRequestDelete(creditCard: CreditCardDTO) {
    setPendingDeletion(creditCard);
  }

  function handleConfirm() {
    if (!pendingDeletion) {
      return;
    }
    onConfirmDelete(pendingDeletion);
    setPendingDeletion(null);
  }

  if (!isLoading && creditCards.length === 0 && totalItems === 0) {
    return (
      <EmptyListState
        title="Nenhum cartão cadastrado"
        subtitle="Crie seu primeiro cartão de crédito para começar a organizar faturas e limites."
      />
    );
  }

  return (
    <>
      <TableCard
        title="Cartões"
        subtitle="Cartões de crédito cadastrados para organizar faturas e limites."
        footer={
          <PaginationControls
            page={page}
            totalPages={totalPages}
            totalItems={totalItems}
            totalLabel="cartões"
            onPageChange={onPageChange}
            disabled={isLoading}
          />
        }
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Bandeira</TableHead>
              <TableHead>Últimos dígitos</TableHead>
              <TableHead>Limite</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {creditCards.map((creditCard) => {
              const isInactive = !creditCard.isActive;

              return (
                <TableRow key={creditCard.id} className={cn(isInactive && 'opacity-60')}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <IconColorBadge color={creditCard.color} icon={<CreditCardIcon icon={creditCard.icon} />} />
                      <span className="font-medium">{creditCard.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {CREDIT_CARD_BRAND_LABELS[creditCard.brand as CreditCardBrandValue] ?? creditCard.brand}
                  </TableCell>
                  <TableCell>{creditCard.lastFourDigits ? `•••• ${creditCard.lastFourDigits}` : '—'}</TableCell>
                  <TableCell>{formatLimit(creditCard.limit)}</TableCell>
                  <TableCell>
                    {isInactive ? (
                      <Badge variant="outline" className="border-destructive/40 text-destructive">
                        Inativo
                      </Badge>
                    ) : (
                      <Badge variant="secondary">Ativo</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => onEdit(creditCard)}>
                        <Pencil className="size-4" />
                        Editar
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={removingId === creditCard.id}
                        onClick={() => handleRequestDelete(creditCard)}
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
        title="Excluir cartão"
        description='Esta ação remove o cartão permanentemente e não pode ser desfeita. Para apenas ocultá-lo sem perder o histórico, use a opção "Cartão ativo" no formulário de edição.'
        itemLabel="Cartão"
        itemValue={pendingDeletion?.name}
        confirmWord="excluir"
        confirmLabel="Excluir"
        isConfirming={pendingDeletion ? removingId === pendingDeletion.id : false}
      />
    </>
  );
}
