import JoinGate from '@/components/JoinGate';
import SalonApp from '@/components/SalonApp';
import { currentPerson } from '@/lib/server/session';
import { loadState } from '@/lib/server/state';

export const dynamic = 'force-dynamic';

const HomePage = async () => {
    const person = await currentPerson();
    if (!person) return <JoinGate />;
    return <SalonApp initial={await loadState(person)} />;
};

export default HomePage;
