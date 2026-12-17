import {chatGPTSignInPath,chatGPTSignOutPath} from './chatgpt-auth';
import Access from './access';
export default function Page(){
 return <Access login={chatGPTSignInPath('/?verwaltung=1')} logout={chatGPTSignOutPath('/')}/>;
}
