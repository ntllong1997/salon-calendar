import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, dayLabel } from '@/lib/time';
import { useSalonContext } from './SalonContext';
import Button from './ui/Button';

const Header = () => {
    const { data, clock, plan, goTo, open, canEdit } = useSalonContext();
    const oldest = addDays(clock.day, -7);
    return (
        <header className='flex flex-wrap items-center gap-2 bg-berry p-4 text-white'>
            <h1 className='min-w-0 flex-1 basis-40 text-title font-semibold'>{data.salon.name}</h1>
            <Button className='md:order-last' onClick={() => open('menu')}>
                Menu
            </Button>
            <div className='mr-auto flex items-center gap-2 md:mr-0'>
                <Button isIcon disabled={plan.day <= oldest} onClick={() => goTo(addDays(plan.day, -1))} aria-label='Day before'>
                    <ChevronLeft aria-hidden />
                </Button>
                {/* The date is a date picker: tap it to jump to any day. */}
                <label className='relative min-w-24 cursor-pointer text-center font-semibold underline decoration-dotted underline-offset-4'>
                    {plan.isToday ? 'Today' : dayLabel(plan.day)}
                    <input
                        type='date'
                        aria-label='Pick a day'
                        className='absolute inset-0 w-full cursor-pointer opacity-0'
                        min={oldest}
                        value={plan.day}
                        onChange={(e) => goTo(e.target.value)}
                        onClick={(e) => e.currentTarget.showPicker?.()}
                    />
                </label>
                <Button isIcon onClick={() => goTo(addDays(plan.day, 1))} aria-label='Day after'>
                    <ChevronRight aria-hidden />
                </Button>
            </div>
            {canEdit && (
                <Button tone='blush' onClick={() => open('booking')}>
                    Add booking
                </Button>
            )}
        </header>
    );
};

export default Header;
