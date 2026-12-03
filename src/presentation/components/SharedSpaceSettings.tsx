'use client';

import React, { useState } from 'react';
import { Settings } from 'lucide-react';
import { LocalSharedSpaceRepository } from '../../infrastructure/repositories/local/LocalSharedSpaceRepository';
import { LocalMembershipRepository } from '../../infrastructure/repositories/local/LocalMembershipRepository';
import { SharedSpace } from '../../core/domain/models/types';
import { CollapsibleSection } from '@/components/ui/collapsible-section';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Button } from '@/components/ui/button';

interface Props {
  space: SharedSpace;
  onChanged: () => void;
  onLeft: () => void;
}

export default function SharedSpaceSettings({ space, onChanged, onLeft }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleToggleMode = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      const repo = new LocalSharedSpaceRepository();
      const nextMode = space.permission_mode === 'strict' ? 'open' : 'strict';
      await repo.setPermissionMode(space.id, nextMode);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar el modo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLeave = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      const repo = new LocalMembershipRepository();
      await repo.leave(space.id);
      onLeft();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo abandonar el espacio.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <CollapsibleSection
      variant="panel"
      defaultOpen={false}
      testId="shared-space-settings"
      icon={<Settings className="size-4" />}
      title={`Ajustes de ${space.name}`}
      subtitle="Permisos y membresía"
    >
      <div className="space-y-4 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-body-md font-medium text-foreground">Modo de permisos</p>
            <p className="text-body-sm text-muted-foreground">
              {space.permission_mode === 'strict'
                ? 'Cada quien edita o borra solo lo suyo'
                : 'Cualquiera puede editar o borrar cualquier movimiento'}
            </p>
          </div>
          <Button size="sm" variant="outline" loading={isSubmitting} onClick={handleToggleMode} disabled={isSubmitting}>
            Cambiar a {space.permission_mode === 'strict' ? 'abierto' : 'estricto'}
          </Button>
        </div>

        {error && <p role="alert" className="text-body-md text-destructive">{error}</p>}

        <Button variant="destructive" className="w-full" onClick={() => setConfirmLeaveOpen(true)} disabled={isSubmitting}>
          Abandonar espacio
        </Button>
      </div>

      <ConfirmDialog
        open={confirmLeaveOpen}
        onOpenChange={setConfirmLeaveOpen}
        title="Abandonar espacio"
        description="¿Seguro que quieres abandonar este espacio? Las deudas pendientes quedan visibles en tu historial."
        confirmLabel="Abandonar"
        busy={isSubmitting}
        onConfirm={handleLeave}
      />
    </CollapsibleSection>
  );
}
