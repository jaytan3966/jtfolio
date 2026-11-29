"use client";
import React, { useState, useRef } from 'react';

import Navbar from './components/navbar';

import Introduction from './components/introduction';
import Projects from './components/sections/projects';
import Experience from './components/sections/experience';
import Courses from './components/sections/courses';
import Contact from './components/sections/contact';
import Socials from './components/sections/socials';

export default function Home() {
  const aboutRef = useRef<HTMLDivElement | null>(null);
  const projectsRef = useRef<HTMLDivElement | null>(null);
  const expRef = useRef<HTMLDivElement | null>(null);
  const courseRef = useRef<HTMLDivElement | null>(null);

  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isSocialsOpen, setIsSocialsOpen] = useState(false);
  const openContact = () => {
    setIsSocialsOpen(false);
    setIsContactOpen(true);
  };
  const closeContact = () => setIsContactOpen(false);
  const openSocials = () => {
    setIsContactOpen(false);
    setIsSocialsOpen(true);
  };
  const closeSocials = () => setIsSocialsOpen(false);

  return (
    <div ref={aboutRef} className="bg-bg text-ink transition-colors duration-300">
      <Navbar aboutRef={aboutRef} projectsRef={projectsRef} expRef={expRef} courseRef={courseRef} openContact={openContact} openSocials={openSocials}/>
      <header className="flex p-4 font-mono" id="about-me">
        <Introduction aboutRef={aboutRef} projectsRef={projectsRef} expRef={expRef} courseRef={courseRef} openContact={openContact}/>
      </header>
      <main className="items-center p-4 font-mono">
        <div ref={projectsRef}><Projects /></div>
        <div ref={expRef}><Experience /></div>
        <div ref={courseRef}><Courses /></div>
      </main>
      <Contact isOpen={isContactOpen} onClose={closeContact}/>
      <Socials isOpen={isSocialsOpen} onClose={closeSocials}/>
    </div>
  );
}
