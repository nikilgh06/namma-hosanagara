import {
  TreePine,
  Wrench,
  Droplets,
  Activity,
  Zap,
  ShieldAlert,
  Truck,
  ShoppingBag,
  HeartPulse,
  AlertTriangle,
  Tractor,
  Cog,
  Sprout,
  Hammer,
  Siren,
  Car,
} from 'lucide-react';

const ICON_MAP: Record<string, React.ReactNode> = {
  TreePine: <TreePine className="w-5 h-5 text-emerald-700" />,
  Wrench: <Wrench className="w-5 h-5 text-amber-700" />,
  Droplets: <Droplets className="w-5 h-5 text-blue-700" />,
  Activity: <Activity className="w-5 h-5 text-cyan-700" />,
  Zap: <Zap className="w-5 h-5 text-yellow-600" />,
  ShieldAlert: <ShieldAlert className="w-5 h-5 text-teal-700" />,
  Truck: <Truck className="w-5 h-5 text-orange-700" />,
  ShoppingBag: <ShoppingBag className="w-5 h-5 text-rose-700" />,
  HeartPulse: <HeartPulse className="w-5 h-5 text-red-700" />,
  AlertTriangle: <AlertTriangle className="w-5 h-5 text-red-600" />,
  Tractor: <Tractor className="w-5 h-5 text-green-700" />,
  Cog: <Cog className="w-5 h-5 text-slate-700" />,
  Sprout: <Sprout className="w-5 h-5 text-emerald-600" />,
  Hammer: <Hammer className="w-5 h-5 text-orange-800" />,
  Siren: <Siren className="w-5 h-5 text-red-600 animate-pulse" />,
  Car: <Car className="w-5 h-5 text-indigo-700" />,
};

export default function CategoryIcon({ name }: { name: string }) {
  return <>{ICON_MAP[name] ?? <Wrench className="w-5 h-5" />}</>;
}
