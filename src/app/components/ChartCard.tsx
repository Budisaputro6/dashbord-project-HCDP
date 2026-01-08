export const ChartCard = ({
    title,
    subtitle,
    children,
}: {
    title: string;
    subtitle?: string;
    children: React.ReactNode;
}) => (
    <div className="rounded-2xl shadow-lg overflow-hidden border border-gray-100 bg-white">
        <div className="bg-gradient-to-r from-[#600DB5] to-[#3B82F6] text-white p-4">
            <h2 className="text-lg font-bold">{title}</h2>
            {subtitle && <p className="text-sm opacity-80">{subtitle}</p>}
        </div>
        <div className="p-4">{children}</div>
    </div>
);