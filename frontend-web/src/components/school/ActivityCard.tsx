import { ThumbsUp, Edit } from 'lucide-react';

interface ActivityCardProps {
  createdAt: string;
  updatedAt: string;
}

export default function ActivityCard({ createdAt, updatedAt }: ActivityCardProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <h3 className="text-sm font-semibold text-gray-900 mb-3">Activity</h3>
      <div className="space-y-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-full flex-shrink-0" style={{ backgroundColor: '#D0E76A' }}>
            <ThumbsUp className="w-4 h-4 text-gray-800" />
          </div>
          <div>
            <p className="text-xs text-gray-500">
              Created {new Date(createdAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
              })}, {new Date(createdAt).toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
              })}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-full flex-shrink-0" style={{ backgroundColor: '#E0F2FE' }}>
            <Edit className="w-4 h-4" style={{ color: '#1E293B' }} />
          </div>
          <div>
            <p className="text-xs text-gray-500">
              Updated {new Date(updatedAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
              })}, {new Date(updatedAt).toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
                hour12: true
              })}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
