export default function GovHeader({ title, subtitle, showEmblem = true }) {
  return (
    <div className="bg-[#003580] text-white">
      {/* Tricolor stripe at top */}
      <div className="h-1 bg-gradient-to-r from-[#FF9933] via-white to-[#1B7A3E]"></div>
      
      <div className="px-4 py-3 flex items-center gap-3">
        {showEmblem && (
          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-[#003580] font-black text-sm">LL</span>
          </div>
        )}
        <div>
          <h1 className="font-bold text-base leading-tight">{title}</h1>
          {subtitle && (
            <p className="text-blue-200 text-xs">{subtitle}</p>
          )}
        </div>
        <div className="ml-auto text-right">
          <p className="text-blue-200 text-xs">भारत सरकार</p>
          <p className="text-blue-200 text-xs">Govt. of India</p>
        </div>
      </div>
    </div>
  );
}
