import React, { createContext, useContext, useState } from 'react';

const AuthModalContext = createContext({
    openLogin: () => {},
    openRegister: () => {},
});

export function AuthModalProvider({ children, onOpen }) {
    return (
        <AuthModalContext.Provider
            value={{
                openLogin: () => onOpen('login'),
                openRegister: () => onOpen('register'),
            }}
        >
            {children}
        </AuthModalContext.Provider>
    );
}

export function useAuthModal() {
    return useContext(AuthModalContext);
}

