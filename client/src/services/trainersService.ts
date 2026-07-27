export type TrainerOption = {
  id: string;
  firstName: string;
  lastName: string;
  displayValue: string;
};

let cached: Promise<TrainerOption[]> | null = null;

type Listener = () => void;
const listeners = new Set<Listener>();

export function getTrainers(): Promise<TrainerOption[]> {
  if (cached) return cached;
  cached = fetch('/api/trainers')
    .then(async (res) => {
      if (!res.ok) throw new Error(`Failed to load trainers: ${res.status}`);
      return (await res.json()) as TrainerOption[];
    })
    .catch((err) => {
      cached = null;
      throw err;
    });
  return cached;
}

export function clearTrainersCache() {
  cached = null;
  listeners.forEach((listener) => {
    try {
      listener();
    } catch (err) {
      console.error('trainers cache listener failed:', err);
    }
  });
}

export function subscribeTrainers(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
