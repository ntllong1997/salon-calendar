'use client';

import { useMemo, useState } from 'react';
import { useClock } from '@/hooks/useClock';
import { useJoinLink } from '@/hooks/useJoinLink';
import { useSalon } from '@/hooks/useSalon';
import { planDay } from '@/lib/schedule';
import DayCalendar from './board/DayCalendar';
import WaitingColumn from './board/WaitingColumn';
import Header from './Header';
import MyNext from './MyNext';
import { SalonProvider } from './SalonContext';
import Sheets from './sheets/Sheets';
import Toast from './ui/Toast';

const SalonApp = ({ initial }) => {
    const { data, act, undo, toast, setToast, isOffline, refresh } = useSalon(initial);
    const clock = useClock(data.salon.timeZone);
    const [pickedDay, setPickedDay] = useState(null); // null = follow today
    const [sheet, setSheet] = useState(null); // { kind, id, preset }
    useJoinLink();

    const day = pickedDay ?? clock?.day;
    const plan = useMemo(() => clock && planDay(data, day, clock), [data, day, clock]);
    if (!clock) return <p className='p-8 text-title font-semibold'>Opening the salon calendar</p>;

    const canEdit = data.me.role !== 'viewer';
    const context = {
        data,
        clock,
        plan,
        act,
        refresh,
        canEdit,
        isOwner: data.me.role === 'owner',
        say: (text) => setToast({ text }),
        open: (kind, id = null, preset = {}) => setSheet({ kind, id, preset }),
        close: () => setSheet(null),
        goTo: (next) => setPickedDay(!next || next === clock.day ? null : next),
    };

    return (
        <SalonProvider value={context}>
            <div className='md:flex md:h-full md:flex-col'>
                <Header />
                {isOffline && <p className='bg-ink px-4 py-2 text-paper'>No connection. This is the last schedule we got.</p>}
                {!canEdit && data.me.isTech && <MyNext />}
                <main className='md:flex md:min-h-0 md:flex-1'>
                    {plan.isToday && <WaitingColumn />}
                    <DayCalendar />
                </main>
            </div>
            {sheet && <Sheets key={`${sheet.kind}-${sheet.id}`} sheet={sheet} />}
            <Toast toast={toast} onUndo={undo} />
        </SalonProvider>
    );
};

export default SalonApp;
