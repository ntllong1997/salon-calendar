import CheckInScreen from '@/components/checkin/CheckInScreen';
import JoinGate from '@/components/JoinGate';
import { checkinServices, currentHost } from '@/lib/server/checkin';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Check in' };

const CheckInPage = async () => {
    const host = await currentHost();
    if (!host) return <JoinGate kind='checkin' />;
    return <CheckInScreen salonName={host.salon.name} services={await checkinServices(host.salon_id)} />;
};

export default CheckInPage;
