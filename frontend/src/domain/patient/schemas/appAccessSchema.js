import { z } from "zod";
import { strongPassword } from "@/domain/auth/schemas/passwordRule";

// A senha provisória do acesso ao app: a regra da senha forte (a que vale é a da API)
export const appAccessSchema = z.object({
  password: strongPassword("A senha provisória"),
});
