import Navbar from "../components/Navbar"
import React from 'react'
import { Outlet } from 'react-router-dom'

const MainLayout = () => {
    return (
        <div className='flex min-h-screen max-w-full flex-col overflow-x-hidden bg-background'>
            <Navbar/>
            <main className='min-w-0 flex-1'>
                <Outlet/>
            </main>
        </div>
    )
}

export default MainLayout
