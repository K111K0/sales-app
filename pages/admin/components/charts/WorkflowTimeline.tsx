import React from 'react';
import { WorkflowStep } from '../../types';
import { CheckCircle2, Circle, Clock } from 'lucide-react';

interface WorkflowTimelineProps {
  steps: WorkflowStep[];
}

const WorkflowTimeline: React.FC<WorkflowTimelineProps> = ({ steps }) => {
  return (
    <div className="relative p-6">
      {/* Vertical Line */}
      <div className="absolute top-0 bottom-0 right-[29px] w-0.5 bg-gray-200" />

      <div className="space-y-8">
        {steps.map((step) => (
          <div key={step.id} className="relative flex items-start gap-4">
            {/* Icon Status */}
            <div className="z-10 flex-shrink-0 bg-white p-1 rounded-full border border-gray-100 shadow-sm">
              {step.status === 'completed' && <CheckCircle2 className="w-8 h-8 text-green-500" />}
              {step.status === 'current' && <Clock className="w-8 h-8 text-blue-500 animate-pulse" />}
              {step.status === 'pending' && <Circle className="w-8 h-8 text-gray-300" />}
            </div>

            {/* Content Card */}
            <div className={`flex-1 card-glass p-4 rounded-xl transition-all duration-300 hover:shadow-md ${step.status === 'current' ? 'border-blue-400 border-2' : ''}`}>
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-bold text-gray-800">{step.title}</h3>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  step.status === 'completed' ? 'bg-green-100 text-green-700' :
                  step.status === 'current' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-strong'
                }`}>
                  {step.assignee}
                </span>
              </div>
              <p className="text-strong text-sm">{step.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WorkflowTimeline;
