package com.senride.photo;

import com.senride.entity.User;

/* Adresse de la photo d'un utilisateur, relative à /api (null s'il n'en a pas). */
public final class Photos {

    private Photos() {}

    public static String url(User user) {
        if (user == null || !user.hasPhoto() || user.isDeleted()) return null;
        return "/users/" + user.getId() + "/photo?v=" + user.getPhotoVersion();
    }
}
