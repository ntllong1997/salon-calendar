'use client';

import { useMemo, useState } from 'react';
import { useClock } from '@/hooks/useClock';
import { useJoinLink } from '@/hooks/useJoinLink';
import { useSalon } from '@/hooks/useSalon';
import { planDay } from '@/lib/schedule';
import { quoteWalkIn } from '@/lib/walkIn';
import DayCalendar from './calendar/DayCalendar';
import Header from './Header';
import MyDay from './MyDay';
import { SalonProvider } from './SalonContext';
import Sheets from './sheets/Sheets';
import Toast from './ui/Toast';
import WalkInPanel from './walkin/WalkInPanel';

const NO_PICKS = { serviceIds: [], isSplit: false, personId: null, name: '' };

const SalonApp = ({ initial }) => {
    const { data, act, undo, toast, setToast, isOffline, refresh } = useSalon(initial);
    const clock = useClock(data.salon.timeZone);
    const [pickedDay, setPickedDay] = useState(null); // null = follow today
    const [picks, setPicks] = useState(NO_PICKS);
    const [sheet, setSheet] = useState(null); // { kind, id, preset }
    useJoinLink();

    const canEdit = data.me.role !== 'viewer';
    const day = pickedDay ?? clock?.day;
    const quote = useMemo(
        () => clock && quoteWalkIn(data, clock, canEdit ? picks : NO_PICKS),
        [data, clock, picks, canEdit]
    );
    const plan = useMemo(() => {
        if (!clock) return null;
        return day === clock.day ? quote.plan : planDay(data, day, clock);
    }, [data, clock, day, quote]);

    if (!clock) return <p className='p-8 text-title font-semibold'>Opening the salon calendar</p>;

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
        goTo: (next) => setPickedDay(next === clock.day ? null : next),
    };
    const isPlainStaff = !canEdit && data.me.isTech;

    return (
        <SalonProvider value={context}>
            <div className='lg:grid lg:h-full lg:grid-cols-[360px_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)]'>
                <Header />
                {canEdit && <WalkInPanel picks={picks} setPicks={setPicks} quote={quote} noPicks={NO_PICKS} />}
                {isPlainStaff && <MyDay />}
                <main className={`flex min-w-0 flex-col ${canEdit || isPlainStaff ? '' : 'lg:col-span-2'}`}>
                    {isOffline && <p className='bg-ink px-4 py-2 text-paper'>No connection. This is the last schedule we got.</p>}
                    <DayCalendar />
                </main>
            </div>
            {sheet && <Sheets key={`${sheet.kind}-${sheet.id}`} sheet={sheet} />}
            <Toast toast={toast} onUndo={undo} />
        </SalonProvider>
    );
};

export default SalonApp;
