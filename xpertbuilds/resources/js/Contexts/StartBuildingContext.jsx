import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import StartBuildingWizardModal from '@/Components/StartBuildingWizardModal';

const StartBuildingContext = createContext({
    open: false,
    step: 'plot',
    setStep: () => {},
    openStartBuilding: () => {},
    closeStartBuilding: () => {},
});

export function StartBuildingProvider({ children }) {
    const [open, setOpen] = useState(false);
    const [step, setStep] = useState('plot');

    const openStartBuilding = useCallback(() => {
        setStep('plot');
        setOpen(true);
    }, []);

    const closeStartBuilding = useCallback(() => {
        setOpen(false);
        if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            if (url.searchParams.has('start')) {
                url.searchParams.delete('start');
                window.history.replaceState({}, '', url.pathname + url.search + url.hash);
            }
        }
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        const params = new URLSearchParams(window.location.search);
        if (params.get('start') === 'building') {
            setStep('plot');
            setOpen(true);
        }
    }, []);

    return (
        <StartBuildingContext.Provider
            value={{
                open,
                step,
                setStep,
                openStartBuilding,
                closeStartBuilding,
            }}
        >
            {children}
            {open && (
                <StartBuildingWizardModal
                    open={open}
                    step={step}
                    setStep={setStep}
                    onClose={closeStartBuilding}
                />
            )}
        </StartBuildingContext.Provider>
    );
}

export function useStartBuilding() {
    return useContext(StartBuildingContext);
}

