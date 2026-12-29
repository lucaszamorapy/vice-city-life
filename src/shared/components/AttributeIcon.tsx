import {
  Activity,
  Apple,
  Eye,
  Gamepad2,
  Heart,
  Moon,
  Zap,
} from 'lucide-react';
import type { AttributeKey } from '../../shared/types/domain';

interface AttributeIconProps {
  attributeKey: AttributeKey;
  size?: number;
  color?: string;
  className?: string;
}

export function AttributeIcon({
  attributeKey,
  size = 18,
  color,
  className = '',
}: AttributeIconProps) {
  const props = { size, color, className, strokeWidth: 2.2 };
  switch (attributeKey) {
    case 'strength':
      return <Heart {...props} fill={color ? color : 'currentColor'} />;
    case 'cardio':
      return <Zap {...props} fill={color ? color : 'currentColor'} />;
    case 'focus':
      return <Eye {...props} />;
    case 'nutrition':
      return <Apple {...props} />;
    case 'sleep':
      return <Moon {...props} />;
    case 'leisure':
      return <Gamepad2 {...props} />;
    default:
      return <Activity {...props} />;
  }
}
