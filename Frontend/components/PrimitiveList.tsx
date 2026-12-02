type Primitive = {
  name: string;
  description: string;
  severity: string;
};

type Props = {
  primitives: Primitive[];
};

export default function PrimitiveList({
  primitives,
}: Props) {
  return (
    <div className="space-y-4">
      {primitives.map((item, index) => (
        <div
          key={index}
          className="rounded-xl border border-slate-200
          bg-white p-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">
              {item.name}
            </h3>

            <span className="rounded-full bg-amber-100
              px-3 py-1 text-sm text-amber-700">
              {item.severity}
            </span>
          </div>

          <p className="mt-2 text-slate-600">
            {item.description}
          </p>
        </div>
      ))}
    </div>
  );
}