type Props = {
  level: "LOW" | "MEDIUM" | "HIGH" | "INSUFFICIENT";
};

export default function RiskBadge({ level }: Props) {
  const styles = {
    LOW: "bg-green-100 text-green-700",
    MEDIUM: "bg-amber-100 text-amber-700",
    HIGH: "bg-red-100 text-red-700",
    INSUFFICIENT: "bg-slate-100 text-slate-700",
  };

  const labels = {
    LOW: "Rủi ro thấp",
    MEDIUM: "Rủi ro trung bình",
    HIGH: "Rủi ro cao",
    INSUFFICIENT: "Chưa đủ dữ liệu",
  };

  return (
    <span
      className={`rounded-full px-4 py-2 text-sm
      font-semibold ${styles[level]}`}
    >
      {labels[level]}
    </span>
  );
}