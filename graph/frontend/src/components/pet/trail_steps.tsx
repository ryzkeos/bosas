import { Check } from 'lucide-react';

interface TrailStep {
  label: string;
  done: boolean;
}

export function TrailSteps({ steps }: { steps: TrailStep[] }) {
  const current = steps.findIndex(step => !step.done);
  return (
    <ol className="trail-steps" aria-label="Progress">
      {steps.map((step, index) => {
        const state = step.done ? 'done' : index === current ? 'current' : 'next';
        return (
          <li key={step.label} className="trail-step" data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
            <span className="trail-node" aria-hidden="true">
              {step.done ? <Check size={14} strokeWidth={3} /> : index + 1}
            </span>
            <span className="trail-label">
              {step.label}
              {step.done && <span className="visually-hidden"> (done)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
