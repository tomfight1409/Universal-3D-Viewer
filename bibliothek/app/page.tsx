import {chatGPTSignInPath,chatGPTSignOutPath} from './chatgpt-auth';
import Library from './library';
export default function Page(){
 return <Library login={chatGPTSignInPath('/?verwaltung=1')} logout={chatGPTSignOutPath('/')}/>;
}
