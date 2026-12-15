import { Connection } from "@/app/types/connection";
import api from "./axios";

export const getConnections = async () => {
  const response = await api.get<Connection[]>("/connections");
  return response;
};
