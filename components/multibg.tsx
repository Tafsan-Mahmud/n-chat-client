import React from 'react';
const Multibg = () => {
  return (
    <div className='absolute inset-0 overflow-hidden z-0'>
      <div className='w-[80vw] h-[80vh] z-6 rounded-full bottom-0 left-[-25vw] blur-[150px] absolute bg-surface' style={{ transform: 'translateY(50%)' }}></div>

      <div className='w-[60vw] h-[60vh] z-6 rounded-full top-0 right-[-10vw] blur-[150px] absolute bg-surface' style={{ transform: 'translateY(-50%)' }}></div>

      <div className='bg-surface/45 absolute inset-0 z-7'></div>
      {/* Subtle grid overlay */}
      <div className='absolute inset-0 z-5' style={{
        backgroundImage: `
      linear-gradient(rgba(255, 255, 255, 0.06) 1.5px, transparent 1.5px),
      linear-gradient(90deg, rgba(255, 255, 255, 0.06) 1.5px, transparent 1.5px)
    `,
        backgroundSize: '100px 100px',
      }} />
      <div className='bg-primary absolute inset-0 z-2'></div>
    </div>
  );
};

export default Multibg;
