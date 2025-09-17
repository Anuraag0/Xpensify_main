import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { authApi } from '../config/api';
import { useToast } from './ToastContext';

// Create the context
const AuthContext = createContext();

// Hook to use the auth context
export const useAuth = () => {
  return useContext(AuthContext);
};

// Inactivity timeout in milliseconds (5 minutes)
const INACTIVITY_TIMEOUT = 5 * 60 * 1000;

// Provider component
export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();
  const inactivityTimerRef = useRef(null);

  // Load user data on initial mount
  useEffect(() => {
    const loadUserData = () => {
      try {
        const userData = JSON.parse(localStorage.getItem('user'));
        if (userData) {
          setCurrentUser(userData);
          // Set session active flag to track browser/tab closures
          sessionStorage.setItem('session_active', 'true');
        }
      } catch (error) {
        console.error("Error parsing stored user data:", error);
      }
      
      setLoading(false);
    };
    
    // Check if this is the first load after the window was closed
    const sessionActive = sessionStorage.getItem('session_active');
    const storedUser = localStorage.getItem('user');
    
    if (storedUser && !sessionActive) {
      // This is a new browser session, clear previous login
      console.log("Detected new browser session - logging out");
      localStorage.removeItem('user');
      setLoading(false);
      addToast("Previous session ended. Please log in again.", "info");
    } else {
      loadUserData();
    }
  }, []);

  // Function to start the inactivity timer
  const startInactivityTimer = () => {
    // Clear any existing timer
    resetInactivityTimer();
    
    // Set a new timer
    inactivityTimerRef.current = setTimeout(() => {
      // If still authenticated, log out due to inactivity
      if (isAuthenticated()) {
        console.log("User inactive for 5 minutes - logging out");
        logout();
        addToast("You have been logged out due to inactivity", "warning");
      }
    }, INACTIVITY_TIMEOUT);
  };

  // Function to reset the inactivity timer
  const resetInactivityTimer = () => {
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = null;
    }
  };

  // Set up user activity tracking
  useEffect(() => {
    if (isAuthenticated()) {
      // List of events to track for user activity
      const activityEvents = [
        'mousedown', 'keydown', 'touchstart', 'scroll', 
        'mousemove', 'click', 'keypress'
      ];
      
      // Event handler to reset the timer
      const handleUserActivity = () => {
        startInactivityTimer();
      };
      
      // Add event listeners
      activityEvents.forEach(event => {
        window.addEventListener(event, handleUserActivity);
      });
      
      // Start the initial timer
      startInactivityTimer();
      
      // Cleanup function
      return () => {
        activityEvents.forEach(event => {
          window.removeEventListener(event, handleUserActivity);
        });
        resetInactivityTimer();
      };
    }
  }, [currentUser]);

  // Handle browser/tab close but not page refresh
  useEffect(() => {
    // Only handle tab/window close, not page refresh
    const handleBeforeUnload = (e) => {
      // This runs when page is closed or refreshed
      // Remove session marker only on browser close, not on refresh
      sessionStorage.setItem('unloading', 'true');
      
      // We need to let the next page load determine if this was a refresh or close
      setTimeout(() => {
        // If we're still here after a timeout, this was a refresh
        // so restore the session marker
        if (document.visibilityState !== 'hidden') {
          sessionStorage.removeItem('unloading');
          sessionStorage.setItem('session_active', 'true');
        }
      }, 0);
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);

    // Handle the case when this is a page refresh
    if (sessionStorage.getItem('unloading')) {
      // This page load happened right after an unload
      // It's likely a refresh, not a new window
      sessionStorage.removeItem('unloading');
      sessionStorage.setItem('session_active', 'true');
    }
    
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);
  
  // Login function
  const login = async (credentials) => {
    try {
      const response = await authApi.login(credentials);
      const userData = response.data;
      
      // Store user data
      localStorage.setItem('user', JSON.stringify(userData));
      sessionStorage.setItem('session_active', 'true');
      
      setCurrentUser(userData);
      
      // Start the inactivity timer
      startInactivityTimer();
      
      return userData;
    } catch (error) {
      const errorMessage = 
        error.response?.data?.message || 
        "Login failed. Please check your credentials.";
      addToast(errorMessage, "error");
      throw error;
    }
  };

  // Register function
  const register = async (userData) => {
    try {
      const response = await authApi.register(userData);
      return response.data;
    } catch (error) {
      const errorMessage = 
        error.response?.data?.message || 
        "Registration failed. Please try again.";
      addToast(errorMessage, "error");
      throw error;
    }
  };

  // Logout function
  const logout = () => {
    localStorage.removeItem('user');
    sessionStorage.removeItem('session_active');
    setCurrentUser(null);
    resetInactivityTimer();
  };

  // Check if user is authenticated
  const isAuthenticated = () => {
    return !!currentUser;
  };

  const value = {
    currentUser,
    loading,
    login,
    register,
    logout,
    isAuthenticated,
    resetInactivityTimer
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
