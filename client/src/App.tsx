import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import { BasicLayout } from "@/components/layout/BasicLayout";

export default function App() {
  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <BasicLayout />
    </LocalizationProvider>
  );
}
