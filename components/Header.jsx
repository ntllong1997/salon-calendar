import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, dayLabel } from '@/lib/time';
import { useSalonContext } from './SalonContext';
import Button from './ui/Button';

const Header = () => {
    const { data, clock, plan, goTo, open, canEdit } = useSalonContext();
    const isOldest = plan.day <= addDays(clock.day, -7);
    return (
        <header className='flex flex-wrap items-center gap-2 bg-berry p-4 text-white lg:col-span-2'>
            <h1 className='min-w-0 flex-1 basis-48 text-title font-semibold'>{data.salon.name}</h1>
            <Button className='sm:order-last' onClick={() => open('menu')}>
                Menu
            </Button>
            <div className='mr-auto flex items-center gap-2 sm:mr-0'>
                <Button isIcon disabled={isOldest} onClick={() => goTo(addDays(plan.day, -1))} aria-label='Day before'>
                    <ChevronLeft aria-hidden />
                </Button>
                <strong className='min-w-24 text-center font-semibold'>{dayLabel(plan.day)}</strong>
                <Button isIcon onClick={() => goTo(addDays(plan.day, 1))} aria-label='Day after'>
                    <ChevronRight aria-hidden />
                </Button>
                {!plan.isToday && <Button onClick={() => goTo(clock.day)}>Today</Button>}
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
