import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={
 title:'Modellbibliothek · Universal 3D Viewer',
 description:'3D-Modelle betrachten und als 3MF oder STL herunterladen.',
 robots:{index:false,follow:false},referrer:'no-referrer',icons:{icon:'/favicon.svg'}
};
export default function Layout({children}:{children:React.ReactNode}){
 return <html lang="de"><body>{children}</body></html>;
}
