import { ChevronLeft, ChevronRight, Menu, Plus } from 'lucide-react';
import { addDays, dayLabel } from '@/lib/time';
import { useSalonContext } from './SalonContext';
import Button from './ui/Button';

const Header = () => {
    const { data, clock, board, goTo, open, canEdit } = useSalonContext();
    const isOldest = board.day <= addDays(clock.day, -7);
    return (
        <header className='flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-2 lg:col-span-full'>
            <h1 className='min-w-0 flex-1 truncate text-title font-semibold'>
                <span className='gold-text'>{data.salon.name}</span>
            </h1>
            <Button isIcon className='sm:order-last' onClick={() => open('menu')} aria-label='Menu'>
                <Menu aria-hidden />
            </Button>
            <div className='flex w-full items-center gap-2 sm:w-auto'>
                <Button isIcon disabled={isOldest} onClick={() => goTo(addDays(board.day, -1))} aria-label='Day before'>
                    <ChevronLeft aria-hidden />
                </Button>
                <strong className='min-w-24 text-center font-semibold'>{board.isToday ? 'Today' : dayLabel(board.day)}</strong>
                <Button isIcon onClick={() => goTo(addDays(board.day, 1))} aria-label='Day after'>
                    <ChevronRight aria-hidden />
                </Button>
                {!board.isToday && <Button onClick={() => goTo(clock.day)}>Today</Button>}
                {canEdit && (
                    <Button tone='go' className='ml-auto' onClick={() => open('customer')}>
                        <Plus aria-hidden size={20} />
                        <span>
                            Add<span className='max-sm:sr-only'> customer</span>
                        </span>
                    </Button>
                )}
            </div>
        </header>
    );
};

export default Header;
