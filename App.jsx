import React, { useState, useEffect } from 'react';
import LiveClock from './components/LiveClock.jsx';
import GoldPriceDisplay from './components/GoldPriceDisplay.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import PriceEditor from './components/PriceEditor.jsx';
import { db } from './firebase-config.js';

const DEFAULT_PRICES = {
    vrtl: { buy: 89500000, sell: 90800000 },
    nhan: { buy: 88400000, sell: 89800000 },
    sjc: { buy: 90000000, sell: 91300000 },
};

const SettingsIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="settings-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
);

const App = () => {
    const [prices, setPrices] = useState(DEFAULT_PRICES);
    const [lastUpdated, setLastUpdated] = useState(Date.now());
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [loading, setLoading] = useState(true);

    const docRef = db ? db.collection('gold_prices').doc('current') : null;

    useEffect(() => {
        if (docRef) {
            const unsubscribe = docRef.onSnapshot(
                (doc) => {
                    if (doc.exists) {
                        const data = doc.data();
                        setPrices(data.prices || DEFAULT_PRICES);
                        setLastUpdated(data.lastUpdated || Date.now());
                    } else {
                        docRef.set({
                            prices: DEFAULT_PRICES,
                            lastUpdated: Date.now()
                        });
                    }
                    setLoading(false);
                },
                (error) => {
                    console.error("Firestore error", error);
                    setLoading(false);
                }
            );
            return () => unsubscribe();
        } else {
            const stored = localStorage.getItem('mockGoldPrices');
            if (stored) {
                try {
                    const parsed = JSON.parse(stored);
                    setPrices(parsed.prices || DEFAULT_PRICES);
                    setLastUpdated(parsed.lastUpdated || Date.now());
                } catch (e) {
                    console.error("Error parsing local mock data", e);
                }
            }
            setLoading(false);

            const handleStorageChange = (e) => {
                if (e.key === 'mockGoldPrices' && e.newValue) {
                    try {
                        const parsed = JSON.parse(e.newValue);
                        setPrices(parsed.prices || DEFAULT_PRICES);
                        setLastUpdated(parsed.lastUpdated || Date.now());
                    } catch (err) {
                        console.error(err);
                    }
                }
            };
            window.addEventListener('storage', handleStorageChange);
            return () => window.removeEventListener('storage', handleStorageChange);
        }
    }, [docRef]);

    const handleSavePrices = async (newPrices) => {
        const timestamp = Date.now();
        if (docRef) {
            await docRef.set({
                prices: newPrices,
                lastUpdated: timestamp
            });
        } else {
            const payload = { prices: newPrices, lastUpdated: timestamp };
            localStorage.setItem('mockGoldPrices', JSON.stringify(payload));
            setPrices(newPrices);
            setLastUpdated(timestamp);
        }
    };

    const formatLastUpdated = (timestamp) => {
        const date = new Date(timestamp);
        const options = {
            timeZone: 'Asia/Ho_Chi_Minh',
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        };
        const formatted = new Intl.DateTimeFormat('vi-VN', options).formatToParts(date);
        const parts = {};
        formatted.forEach(({ type, value }) => {
            parts[type] = value;
        });
        return `${parts.hour}:${parts.minute}:${parts.second} ${parts.day}/${parts.month}/${parts.year}`;
    };

    if (loading) {
        return <div style={{ color: 'white', textAlign: 'center', marginTop: '20vh' }}>Đang tải dữ liệu...</div>;
    }

    return (
        <React.Fragment>
            <header className="header">
                <div className="store-title">VÀNG BẠC ĐÁ QUÝ</div>
                <LiveClock />
                <button 
                    className="settings-btn" 
                    onClick={() => setIsSettingsOpen(true)}
                    title="Cài đặt"
                >
                    <SettingsIcon />
                </button>
            </header>

            <main className="main-content">
                <GoldPriceDisplay prices={prices} />
            </main>

            <footer className="footer">
                Giá vàng cập nhật lúc {formatLastUpdated(lastUpdated)}
            </footer>

            <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)}>
                <PriceEditor 
                    prices={prices} 
                    onSave={handleSavePrices} 
                    onCancel={() => setIsSettingsOpen(false)} 
                />
            </SettingsModal>
        </React.Fragment>
    );
};

export default App;
