import { linkFor } from '@/lib/links';
import { useSalonContext } from '../SalonContext';
import ShareLink from '../ShareLink';
import Sheet from '../ui/Sheet';

/** The link that turns a tablet into the customer check-in screen. */
const CheckinSheet = () => {
    const { data, close } = useSalonContext();
    return (
        <Sheet title='Check-in tablet' onClose={close}>
            <p>Open this link once on the tablet customers use. They type their name, pick services, and show up on your waiting list.</p>
            <ShareLink url={linkFor('checkin', data.me.checkinKey)} message='Open this on the check-in tablet.' />
            <p className='text-soft'>The link can only check people in. It can&apos;t open the board. If you get a new private link for yourself, set up the tablet again.</p>
        </Sheet>
    );
};

export default CheckinSheet;
