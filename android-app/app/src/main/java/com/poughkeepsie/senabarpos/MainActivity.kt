package com.poughkeepsie.senabarpos

import android.accounts.Account
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.lifecycle.lifecycleScope
import com.google.android.gms.auth.GoogleAuthUtil
import com.google.android.gms.auth.api.signin.GoogleSignIn
import com.google.android.gms.auth.api.signin.GoogleSignInClient
import com.google.android.gms.auth.api.signin.GoogleSignInOptions
import com.google.android.gms.common.api.Scope
import com.poughkeepsie.senabarpos.ui.PosViewModel
import com.poughkeepsie.senabarpos.ui.SenaBarPosApp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    private val viewModel: PosViewModel by viewModels()
    private lateinit var googleSignInClient: GoogleSignInClient

    private val driveScope = "https://www.googleapis.com/auth/drive.file"
    private val sheetsScope = "https://www.googleapis.com/auth/spreadsheets"

    private val googleSignInLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val task = GoogleSignIn.getSignedInAccountFromIntent(result.data)
        runCatching { task.result }.onSuccess { account ->
            val email = account.email ?: return@onSuccess
            val androidAccount: Account = account.account ?: Account(email, "com.google")
            lifecycleScope.launch(Dispatchers.IO) {
                runCatching {
                    GoogleAuthUtil.getToken(
                        this@MainActivity,
                        androidAccount,
                        "oauth2:$driveScope $sheetsScope"
                    )
                }.onSuccess { token ->
                    viewModel.setGoogleSession(email, token)
                }.onFailure { err ->
                    viewModel.postNotice("Could not obtain Google token: ${err.message}")
                }
            }
        }.onFailure {
            viewModel.postNotice("Google sign-in was cancelled.")
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val gso = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
            .requestEmail()
            .requestScopes(Scope(driveScope), Scope(sheetsScope))
            .build()
        googleSignInClient = GoogleSignIn.getClient(this, gso)

        setContent {
            SenaBarPosApp(
                viewModel = viewModel,
                onLaunchGoogleSignIn = {
                    googleSignInLauncher.launch(googleSignInClient.signInIntent)
                },
                onSignOutGoogle = {
                    googleSignInClient.signOut()
                    viewModel.clearGoogleSession()
                }
            )
        }
    }
}
