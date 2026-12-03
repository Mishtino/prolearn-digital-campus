import Link from "next/link";
import DigitalLibrary from "../../../components/DigitalLibrary";
export const metadata={title:"Digital library | Prolearn",robots:{index:false,follow:false}};
export default function Page(){return <main id="main" className="library-page"><Link href="/student">Back to student workspace</Link><h1>Digital library</h1><p>Explore open educational resources and independent learning materials.</p><p role="note">Demonstration library. Private course materials, borrowing and institutional subscriptions are not available.</p><DigitalLibrary/></main>}
