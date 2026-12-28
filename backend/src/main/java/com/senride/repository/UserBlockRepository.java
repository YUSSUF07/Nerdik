package com.senride.repository;

import com.senride.entity.UserBlock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserBlockRepository extends JpaRepository<UserBlock, Long> {

    Optional<UserBlock> findByBlockerIdAndBlockedId(Long blockerId, Long blockedId);

    List<UserBlock> findByBlockerIdOrderByCreatedAtDesc(Long blockerId);

    /* Vrai si l'un des deux a bloqué l'autre */
    @Query("select count(b) > 0 from UserBlock b where "
            + "(b.blocker.id = :a and b.blocked.id = :b) or (b.blocker.id = :b and b.blocked.id = :a)")
    boolean existsBetween(@Param("a") Long a, @Param("b") Long b);

    /* Tous les utilisateurs à cacher pour :userId (ceux qu'il a bloqués et ceux qui l'ont bloqué) */
    @Query("select b.blocked.id from UserBlock b where b.blocker.id = :userId")
    List<Long> findBlockedIds(@Param("userId") Long userId);

    @Query("select b.blocker.id from UserBlock b where b.blocked.id = :userId")
    List<Long> findBlockerIds(@Param("userId") Long userId);

    @Modifying
    @Query("delete from UserBlock b where b.blocker.id = :userId or b.blocked.id = :userId")
    void deleteAllInvolving(@Param("userId") Long userId);
}
