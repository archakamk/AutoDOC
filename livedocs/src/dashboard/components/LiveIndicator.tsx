import React from 'react';

interface LiveIndicatorProps {
  status: 'connecting' | 'connected' | 'disconnected';
  lastUpdate: string | null;
}

export default function LiveIndicator({ status, lastUpdate }: LiveIndicatorProps) {
  const dotColor =
    status === 'connected'
      ? 'bg-emerald-500'
      : status === 'connecting'
        ? 'bg-yellow-500'
        : 'bg-red-500';

  const statusText =
    status === 'connected'
      ? 'Live'
      : status === 'connecting'
        ? 'Connecting'
        : 'Offline';

  return (
    <div className="flex items-center gap-1.5" title={`Status: ${statusText}${lastUpdate ? `\nLast update: ${lastUpdate}` : ''}`}>
      <span className="relative flex h-2.5 w-2.5">
        {status === 'connected' && (
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        )}
        <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${dotColor}`} />
      </span>
      <span className={`text-xs ${status === 'connected' ? 'text-emerald-400' : status === 'connecting' ? 'text-yellow-400' : 'text-red-400'}`}>
        {statusText}
      </span>
    </div>
  );
}
