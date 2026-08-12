import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import DarkVeil from '../components/ReactBits/DarkVeil';
import SplitText from '@/components/ReactBits/SplitText';

export default function Welcome() {
    const { auth } = usePage<SharedData>().props;

    return (
        <>
            <Head title="Welcome">
                <link rel="preconnect" href="https://fonts.bunny.net" />
                <link href="https://fonts.bunny.net/css?family=instrument-sans:400,500,600" rel="stylesheet" />
            </Head>
            <div style={{ width: '100%', height: '100vh', position: 'absolute', zIndex: 1 }}>
                <DarkVeil />
            </div>

            <div className='flex justify-center flex-col' style={{ position: 'relative' ,zIndex: 2}}>
                <div style={{ marginTop: 200 }}></div>
                <br/>
                <SplitText
                    text="Welcome to Brainbean Workspace!"
                    className="text-5xl font-semibold text-center text-[#EDEDEC]"
                    ease="elastic.out(1,0.3)"
                    splitType='chars'
                    delay={10}
                    duration={2}
                />

                <nav className="flex items-center justify-center gap-4 p-6  ">
                    {auth.user ? (
                        <Link
                            href={route('dashboard')}
                            className="inline-block rounded-sm border border-[#3E3E3A] px-5 py-1.5 text-sm leading-normal text-[#EDEDEC] hover:border-[#62605b]"
                        >
                            Dashboard
                        </Link>
                    ) : (
                        <>
                            <Link
                                href={route('login')}
                                className="inline-block rounded-sm border border-transparent px-5 py-1.5 text-sm leading-normal text-[#EDEDEC] hover:border-[#3E3E3A]"
                            >
                                Log in
                            </Link>
                            {/* <Link
                                href={route('register')}
                                className="inline-block rounded-sm border border-[#3E3E3A] px-5 py-1.5 text-sm leading-normal text-[#EDEDEC] hover:border-[#62605b]"
                            >
                                Register
                            </Link> */}
                        </>
                    )}
                </nav>
            </div>
        </>
    );
}
