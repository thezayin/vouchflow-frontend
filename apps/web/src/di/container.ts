import {
  BuildCodeSnippetUseCase,
  ExecuteApiSampleUseCase,
  FilterEndpointsUseCase,
  LoadApiDocsUseCase,
  LoginUseCase,
  RequestPasswordResetUseCase,
  ResendOtpUseCase,
  ResetPasswordUseCase,
  SignupUseCase,
  VerifyOtpUseCase,
} from '@vouchflow/core-domain';
import {
  HttpAdminRepository,
  HttpAuthRepository,
  HttpDashboardRepository,
  HttpDocsRepository,
  TokenStorage,
} from '@vouchflow/core-data';
import { DocsUseCases } from '@vouchflow/feature-docs';
import { AuthUseCases } from '@vouchflow/feature-auth';

export const tokenStorage = new TokenStorage();
export const authRepository = new HttpAuthRepository(tokenStorage);
export const dashboardRepository = new HttpDashboardRepository(tokenStorage);
export const adminRepository = new HttpAdminRepository(tokenStorage);
const docsRepository = new HttpDocsRepository();

export const docsUseCases: DocsUseCases = {
  loadApiDocs: new LoadApiDocsUseCase(docsRepository),
  filterEndpoints: new FilterEndpointsUseCase(),
  buildCodeSnippet: new BuildCodeSnippetUseCase(),
  executeApiSample: new ExecuteApiSampleUseCase(docsRepository),
};

export const authUseCases: AuthUseCases = {
  loginUseCase: new LoginUseCase(authRepository),
  signupUseCase: new SignupUseCase(authRepository),
  verifyOtpUseCase: new VerifyOtpUseCase(authRepository),
  resendOtpUseCase: new ResendOtpUseCase(authRepository),
  requestPasswordResetUseCase: new RequestPasswordResetUseCase(authRepository),
  resetPasswordUseCase: new ResetPasswordUseCase(authRepository),
};
