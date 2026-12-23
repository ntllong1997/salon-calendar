import { activeServices } from '@/lib/schedule';
import { useSalonContext } from '../SalonContext';
import { Group } from '../ui/fields';

/** Services as big buttons. Tap one, or more for a combo. */
const ServicePicker = ({ picked, onChange }) => {
    const { data } = useSalonContext();
    const toggle = (id) => onChange(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
    return (
        <Group label='Service'>
            <div className='flex flex-wrap gap-2'>
                {activeServices(data).map((s) => (
                    <button
                        key={s.id}
                        type='button'
                        aria-pressed={picked.includes(s.id)}
                        onClick={() => toggle(s.id)}
                        className={`min-h-11 rounded-lg border px-4 ${picked.includes(s.id) ? 'border-rose bg-rose font-semibold text-white' : 'border-soft'}`}
                    >
                        {s.name}
                    </button>
                ))}
            </div>
        </Group>
    );
};

export default ServicePicker;
