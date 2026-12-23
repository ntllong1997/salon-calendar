import { callApi } from '@/lib/api';
import { useSalonContext } from '../SalonContext';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';

const ROLE_TEXT = { owner: 'You own this board.', editor: 'You can change the board.', viewer: 'You can look, but not change the board.' };

const MenuSheet = () => {
    const { data, open, close, canEdit, isOwner, say } = useSalonContext();
    const { me } = data;
    const handleSignOut = async () => {
        try {
            await callApi('/api/session', undefined, 'DELETE');
            window.location.replace('/');
        } catch (error) {
            say(error.message);
        }
    };
    return (
        <Sheet title={data.people[me.id]?.name ?? 'Menu'} onClose={close}>
            <p>{ROLE_TEXT[me.role]}</p>
            <div className='grid gap-2'>
                {canEdit && <Button onClick={() => open('checkin')}>Check-in tablet</Button>}
                {me.isTech && <Button onClick={() => open('phone')}>My iPhone calendar</Button>}
                {isOwner && <Button onClick={() => open('people')}>People and links</Button>}
                {isOwner && <Button onClick={() => open('settings')}>Hours and services</Button>}
                <Button onClick={handleSignOut}>Sign out on this device</Button>
            </div>
        </Sheet>
    );
};

export default MenuSheet;
