"use client"

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useUser } from "~/hooks/api/auth";
// import { api } from "~/trpc/server";



export default function Home() {
  // const { status } = await api.health.getHealth.query();

  const { user } = useUser();
  const router = useRouter();

  useEffect(() => {
    if(user && user.id) {
      router.replace('/dashboard');
    } 
  }, [user, router]);
  
  return (
    <main className="min-h-screen min-w-screen flex justify-center items-center">
      <div>
        {JSON.stringify(user, null, 2)}
      </div>
    </main>
  );
}
