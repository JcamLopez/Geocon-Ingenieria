import { dangerButton, secondaryButton } from './styles';

interface Props {
  name: string;
  isActive: boolean;
  disabled: boolean;
  onUp?: () => void;
  onDown?: () => void;
  onEdit: () => void;
  onToggle: () => void;
  onDelete?: () => void;
  deleteHint?: string;
}

/** Acciones de una fila ordenable. Sin `onUp`/`onDown`/`onDelete` el botón queda deshabilitado. */
export function RowActions(props: Props) {
  const { name, isActive, disabled, onUp, onDown, onEdit, onToggle, onDelete } = props;
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        aria-label={`Subir ${name}`}
        onClick={onUp}
        disabled={disabled || !onUp}
        className={secondaryButton}
      >
        ↑
      </button>
      <button
        type="button"
        aria-label={`Bajar ${name}`}
        onClick={onDown}
        disabled={disabled || !onDown}
        className={secondaryButton}
      >
        ↓
      </button>
      <button type="button" onClick={onEdit} className={secondaryButton}>
        Editar
      </button>
      <button type="button" onClick={onToggle} disabled={disabled} className={secondaryButton}>
        {isActive ? 'Desactivar' : 'Activar'}
      </button>
      <button
        type="button"
        onClick={() => window.confirm(`¿Eliminar «${name}»?`) && onDelete?.()}
        disabled={disabled || !onDelete}
        title={onDelete ? undefined : props.deleteHint}
        className={dangerButton}
      >
        Eliminar
      </button>
    </div>
  );
}
