//Layout.jsx
import React from 'react';
import Navbar from './Navbar';

const Layout = ({ children }) => {
  return (
    <>
      <Navbar />
      <main 
        style={{
          marginLeft: '280px',
          minHeight: '100vh',
          backgroundColor: '#f8fafc',
          backgroundImage: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
          padding: '24px',
          position: 'relative',
          zIndex: 1,
          width: 'calc(100vw - 280px)',
          overflow: 'auto',
          border: 'none'
        }}
      >
        {children}
      </main>
    </>
  );
};

export default Layout;
