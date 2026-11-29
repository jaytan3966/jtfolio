"use client";
import React, { useState, useRef } from "react";
import { useTheme } from "@/app/context/themecontext";

import ResumeUploadModal from "@/app/components/admin/resumeUploadModal";
import Navbar from "@/app/components/navbar";
import Introduction from "@/app/components/introduction";
import Projects from "@/app/components/sections/projects";
import Experience from "@/app/components/sections/experience";
import Courses from "@/app/components/sections/courses";
import Contact from "@/app/components/sections/contact";
import Socials from "@/app/components/sections/socials";

import { logoutAction } from "./actions";

export default function AdminHome() {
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
            <div
                ref={aboutRef}
                className="bg-bg text-ink transition-colors duration-300"
            >
                <Navbar
                    aboutRef={aboutRef}
                    projectsRef={projectsRef}
                    expRef={expRef}
                    courseRef={courseRef}
                    openContact={openContact}
                    openSocials={openSocials}
                />

                <AdminBadge />

                <header className="flex p-4 font-mono" id="about-me">
                    <Introduction
                        aboutRef={aboutRef}
                        projectsRef={projectsRef}
                        expRef={expRef}
                        courseRef={courseRef}
                        openContact={openContact}
                        admin
                    />
                </header>
                <main className="items-center p-4 font-mono sm:2xl">
                    <div ref={projectsRef}>
                        <Projects />
                    </div>
                    <div ref={expRef}>
                        <Experience admin />
                    </div>
                    <div ref={courseRef}>
                        <Courses admin />
                    </div>
                </main>
                <Contact isOpen={isContactOpen} onClose={closeContact} />
                <Socials isOpen={isSocialsOpen} onClose={closeSocials} />
            </div>
    );
}

function AdminBadge() {
    const { isDarkMode } = useTheme();
    const [resumeOpen, setResumeOpen] = useState(false);
    return (
        <div className="fixed bottom-4 right-4 z-[105] flex items-center gap-2 font-mono">
            <span
                className={`px-3 py-1 rounded-full text-xs font-bold border-2 backdrop-blur-md ${
                    isDarkMode
                        ? "bg-black/60 border-white/40 text-white"
                        : "bg-white/80 border-black/40 text-black"
                }`}
                title="You're editing as admin"
            >
                ADMIN
            </span>
            <button
                type="button"
                onClick={() => setResumeOpen(true)}
                title="Update resume PDF"
                className={`px-3 py-1 rounded-full text-xs font-bold border-2 backdrop-blur-md cursor-pointer transition-colors duration-300 ${
                    isDarkMode
                        ? "bg-black/60 border-white/40 text-white hover:bg-white hover:text-black"
                        : "bg-white/80 border-black/40 text-black hover:bg-black hover:text-white"
                }`}
            >
                RESUME
            </button>
            {resumeOpen && <ResumeUploadModal onClose={() => setResumeOpen(false)} />}
            <form action={logoutAction}>
                <button
                    type="submit"
                    title="Sign out"
                    className={`px-3 py-1 rounded-full text-xs font-bold border-2 backdrop-blur-md cursor-pointer transition-colors duration-300 ${
                        isDarkMode
                            ? "bg-black/60 border-white/40 text-white hover:bg-white hover:text-black"
                            : "bg-white/80 border-black/40 text-black hover:bg-black hover:text-white"
                    }`}
                >
                    LOGOUT
                </button>
            </form>
        </div>
    );
}
