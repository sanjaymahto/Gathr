import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { PublicOnly, RequireAuth } from './components/auth/RequireAuth'
import { AppToaster } from './components/common/AppToaster'
import { DashboardPage } from './pages/DashboardPage'
import { ArticleReaderPage } from './pages/ArticleReaderPage'
import { SourcesPage } from './pages/SourcesPage'
import { LoginPage } from './pages/LoginPage'
import { SignupPage } from './pages/SignupPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { OnboardingInterestsPage } from './pages/OnboardingInterestsPage'
import { ProfilePage } from './pages/ProfilePage'
import { MySpacePage } from './pages/MySpacePage'
import { MySpaceArticlePage } from './pages/MySpaceArticlePage'
import { MySpaceEditorPage } from './pages/MySpaceEditorPage'
import { PublicProfilePage } from './pages/PublicProfilePage'
import { PublicArticlePage } from './pages/PublicArticlePage'

const App = () => {
  return (
    <BrowserRouter>
      <AppToaster />
      <Routes>
        <Route
          path="/login"
          element={
            <PublicOnly>
              <LoginPage />
            </PublicOnly>
          }
        />
        <Route
          path="/signup"
          element={
            <PublicOnly>
              <SignupPage />
            </PublicOnly>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <PublicOnly>
              <ForgotPasswordPage />
            </PublicOnly>
          }
        />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route
          path="/onboarding/interests"
          element={
            <RequireAuth requireOnboardingComplete={false}>
              <OnboardingInterestsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/*"
          element={
            <RequireAuth>
              <AppShell>
                <Routes>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/articles/:id" element={<ArticleReaderPage />} />
                  <Route path="/sources" element={<SourcesPage />} />
                  <Route path="/my-space" element={<MySpacePage />} />
                  <Route path="/my-space/new" element={<MySpaceEditorPage />} />
                  <Route path="/my-space/:id" element={<MySpaceArticlePage />} />
                  <Route path="/my-space/:id/edit" element={<MySpaceEditorPage />} />
                  <Route path="/u/:username" element={<PublicProfilePage />} />
                  <Route path="/u/:username/articles/:id" element={<PublicArticlePage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </AppShell>
            </RequireAuth>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
