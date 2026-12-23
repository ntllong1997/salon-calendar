'use client';

import { useMemo, useState } from 'react';
import { useClock } from '@/hooks/useClock';
import { useJoinLink } from '@/hooks/useJoinLink';
import { usePlacing } from '@/hooks/usePlacing';
import { useSalon } from '@/hooks/useSalon';
import { dayBoard } from '@/lib/board';
import Board from './board/Board';
import Header from './Header';
import MyDay from './MyDay';
import { SalonProvider } from './SalonContext';
import Sheets from './sheets/Sheets';
import Toast from './ui/Toast';
import WaitingPanel from './waiting/WaitingPanel';

const SalonApp = ({ initial }) => {
    const { data, act, undo, toast, setToast, isOffline, refresh } = useSalon(initial);
    const clock = useClock(data.salon.timeZone);
    const [pickedDay, setPickedDay] = useState(null); // null = follow today
    const [sheet, setSheet] = useState(null); // { kind, id, preset }
    useJoinLink('board');

    const day = pickedDay ?? clock?.day;
    const placement = usePlacing({ data, day, act, clearToast: () => setToast(null) });
    const board = useMemo(() => clock && dayBoard(data, day, clock), [data, clock, day]);

    if (!clock) return <p className='p-8 text-title font-semibold'>Opening the salon board</p>;

    const canEdit = data.me.role !== 'viewer';
    const isPlainStaff = !canEdit && data.me.isTech;
    const { placing, stopPlacing } = placement;
    const context = {
        data,
        clock,
        board,
        act,
        refresh,
        canEdit,
        isOwner: data.me.role === 'owner',
        say: (text) => setToast({ text }),
        open: (kind, id = null, preset = {}) => setSheet({ kind, id, preset }),
        close: () => setSheet(null),
        goTo: (next) => setPickedDay(next === clock.day ? null : next),
        ...placement,
    };

    return (
        <SalonProvider value={context}>
            <div className={`flex h-dvh flex-col lg:grid lg:grid-rows-[auto_minmax(0,1fr)] ${canEdit || isPlainStaff ? 'lg:grid-cols-[320px_minmax(0,1fr)]' : 'lg:grid-cols-1'}`}>
                <Header />
                {canEdit && <WaitingPanel />}
                {isPlainStaff && <MyDay />}
                <main className='flex min-h-0 min-w-0 flex-1 flex-col'>
                    {isOffline && (
                        <p role='status' className='bg-ink px-4 py-2 text-black'>
                            No connection. This is the last board we got.
                        </p>
                    )}
                    <Board />
                </main>
            </div>
            {sheet && <Sheets key={`${sheet.kind}-${sheet.id}`} sheet={sheet} />}
            <div role='status' aria-live='polite' className='pointer-events-none fixed inset-x-4 bottom-4 z-20 mx-auto grid max-w-md gap-2'>
                {toast && <Toast text={toast.text} actionLabel={toast.undo && 'Undo'} onAction={undo} />}
                {placing && <Toast tone='gold' text={`Tap a time for ${placing.name || 'Guest'}`} actionLabel='Cancel' onAction={stopPlacing} />}
            </div>
        </SalonProvider>
    );
};

export default SalonApp;
