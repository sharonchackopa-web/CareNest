import Navbar from "./components/common/Navbar.jsx";
import { BrowserRouter } from "react-router-dom";
import { createRoot } from 'react-dom/client';
import CareNestFooter from "./pages/CareNestFooter.jsx";
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
 <BrowserRouter>
 <Navbar/>

  <App/>

<CareNestFooter/>

 </BrowserRouter>
)
