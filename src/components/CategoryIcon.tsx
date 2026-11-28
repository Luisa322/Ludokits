import { CategoryId } from '../types/catalog';

interface CategoryIconProps {
  categoryId: CategoryId | 'todos';
  className?: string;
}

export function CategoryIcon({
  categoryId,
  className = 'w-5 h-5',
}: CategoryIconProps) {
  const commonProps = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
    className,
  };

  switch (categoryId) {
    // 1. Bebés · Estimulación sensorial: sonajero artesanal y ondas sensoriales suaves
    case 'bebes-estimulacion-sensorial':
      return (
        <svg {...commonProps}>
          <circle cx="14.5" cy="9.5" r="4.5" />
          <path d="M11.3 12.7L5.6 18.4a1.6 1.6 0 1 1-2.2-2.2l5.7-5.7" />
          <path d="M13 8.2c.8-.8 2-.8 2.8 0" />
          <path d="M18.8 5.2a6 6 0 0 1 0 8.5" />
          <path d="M6.5 5.5a4.5 4.5 0 0 0-2 3.8" />
        </svg>
      );

    // 2. Motricidad fina y coordinación: pinza fina sosteniendo pieza encajable
    case 'motricidad-fina-coordinacion':
      return (
        <svg {...commonProps}>
          <path d="M5 4l5.5 7.5" />
          <path d="M19 4l-5.5 7.5" />
          <circle cx="12" cy="14.5" r="2.2" />
          <path d="M6 19.5h12" />
          <path d="M8.5 19.5v-1.2a1.3 1.3 0 0 1 1.3-1.3h4.4a1.3 1.3 0 0 1 1.3 1.3v1.2" />
        </svg>
      );

    // 3. Pensamiento lógico y atención: lupa de observación sobre figuras de patrón
    case 'pensamiento-logico-atencion':
      return (
        <svg {...commonProps}>
          <circle cx="10.5" cy="10.5" r="6" />
          <path d="M15 15l4.8 4.8" />
          <path d="M10.5 7.5l2.3 4h-4.6l2.3-4z" />
          <path d="M4 19.5h5" />
        </svg>
      );

    // 4. Construcción e imaginación: bloques apilados formando arco y torre
    case 'construccion-imaginacion':
      return (
        <svg {...commonProps}>
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.2" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.2" />
          <rect x="8.5" y="6.5" width="7" height="7" rx="1.2" />
          <path d="M12 3.5v1.2" />
          <path d="M16.5 4.8l-.8.8" />
          <path d="M7.5 4.8l.8.8" />
        </svg>
      );

    // 5. Lenguaje, letras y aprendizaje: tarjeta / libro abierto con trazo de letra y sonido
    case 'lenguaje-letras-aprendizaje':
      return (
        <svg {...commonProps}>
          <path d="M3.5 6.5A2.5 2.5 0 0 1 6 4h4.5a1.5 1.5 0 0 1 1.5 1.5V19a1.5 1.5 0 0 0-1.5-1.5H6a2.5 2.5 0 0 0-2.5 2.5V6.5z" />
          <path d="M20.5 6.5A2.5 2.5 0 0 0 18 4h-4.5A1.5 1.5 0 0 0 12 5.5V19a1.5 1.5 0 0 1 1.5-1.5H18a2.5 2.5 0 0 1 2.5 2.5V6.5z" />
          <path d="M6.2 13l1.55-4.5L9.3 13" />
          <path d="M6.7 11.7h2.1" />
          <path d="M15 9.5h2.5" />
          <path d="M15 12.5h2.5" />
        </svg>
      );

    // 6. Recursos para acompañamiento terapéutico: manos protectoras con brote de cuidado
    case 'acompanamiento-terapeutico':
      return (
        <svg {...commonProps}>
          <path d="M12 13.5V7.5" />
          <path d="M12 8.5c0-2.4 1.8-4 4-4 0 2.3-1.6 4-4 4z" />
          <path d="M12 10.2c0-2-1.5-3.4-3.5-3.4 0 1.9 1.3 3.4 3.5 3.4z" />
          <path d="M4.5 15.5c1.8 0 3.1.8 4.4 1.8 1.2.9 2.1 1.2 3.1 1.2s1.9-.3 3.1-1.2c1.3-1 2.6-1.8 4.4-1.8" />
          <path d="M5.5 19.5h13" />
        </svg>
      );

    // 7. Complementos y empaques: bolsa de regalo artesanal con asa y detalle cálido
    case 'complementos-empaques':
      return (
        <svg {...commonProps}>
          <path d="M5.5 8.5h13l1 11a1.2 1.2 0 0 1-1.2 1.3H5.7a1.2 1.2 0 0 1-1.2-1.3l1-11z" />
          <path d="M8.8 8.5V6.8a3.2 3.2 0 0 1 6.4 0v1.7" />
          <path d="M12 13.2c-.8-1-2.3-.7-2.3.5 0 1.1 2.3 2.5 2.3 2.5s2.3-1.4 2.3-2.5c0-1.2-1.5-1.5-2.3-.5z" />
        </svg>
      );

    // Todas las categorías: cuadrícula armoniosa de cuatro piezas
    default:
      return (
        <svg {...commonProps}>
          <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
          <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
          <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
          <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
        </svg>
      );
  }
}
